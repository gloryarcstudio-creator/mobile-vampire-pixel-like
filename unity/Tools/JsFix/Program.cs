// JsFix: the second half of the core.js → C# port helper. js2cs.py turns JavaScript into rough C# by text rules; this
// tool reads that C# with the compiler's own semantic model (every type the port already knows) and rewrites what
// only types can decide:
//   if (e.slowT) / !x / a && b   on a number, string or object      → T(…)
//   a || b                        as a value: numbers, strings → Or(a, b); objects → a ?? b
//   x == null / x == UNDEF        on a number                        → double.IsNaN(x)
//   x ?? y                        on a number                        → Nz(x, y)
//   x = null / UNDEF              into a number                      → double.NaN
//   new OBJ { … }                 → the class the target wants, else the smallest state class with all those fields
//   [a, b] / []  / { } members    → new List<T> { … } / new T[] { … } / new JsMap<T>() for the target type
//   int / int                     → (double)int / int, as JavaScript divides
//   "a" + x on a number           → "a" + JsNum.ToString(x), as JavaScript prints numbers
//   xs.sort((a, b) => d)          → StableSort(xs, (a, b) => Cmp(d))
//   xs.slice() / arr.Contains(x)  → new List<T>(xs) / Has(arr, x)
//   xs.splice(i, 1);              → xs.RemoveAt(i);    xs.length = n; → xs.RemoveRange(n, …)
//   var best = null;              → the type later put in it (a number: double best = double.NaN)
//   forEnemiesNear(…, e => { return false; … return; }) → every other way out returns true
//   f(…, double v, …) using v.x   → the type every call passes there
//   var u = k => …                → Func<double, double> u = …
//   foreach (var x in list)       → an index loop over the list it started on (as for-of, which sees items added on the way)
//   static RET f(…)               → the type its returns give; (double, double) for return [vx, vy]
// It works in passes (a fix often types the code around it) and prints the compile errors that are left in the given
// files, except names nothing declares yet (listed once at the end).
//   dotnet run -c Release --project unity/Tools/JsFix -- unity/Assets/Scripts/Core Sim.Events1.cs [more files]
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using Microsoft.CodeAnalysis.Text;

static class JsFix
{
    static readonly CSharpParseOptions Parse = new CSharpParseOptions(LanguageVersion.Preview);

    static int Main(string[] args)
    {
        var dir = Path.GetFullPath(args[0]);
        var files = Directory.GetFiles(dir, "*.cs", SearchOption.AllDirectories).OrderBy(f => f, StringComparer.Ordinal).ToList();
        var targets = new HashSet<string>(args.Skip(1).Select(a => files.First(f => f.EndsWith("/" + a) || f == Path.GetFullPath(a))));
        var refs = ((string)AppContext.GetData("TRUSTED_PLATFORM_ASSEMBLIES")).Split(Path.PathSeparator)
            .Where(p => { var n = Path.GetFileName(p); return n.StartsWith("System.") || n == "mscorlib.dll" || n == "netstandard.dll"; })
            .Select(p => (MetadataReference)MetadataReference.CreateFromFile(p)).ToList();
        CSharpCompilation comp = null;
        for (int pass = 0; pass < 40; pass++)
        {
            var trees = files.Select(f => CSharpSyntaxTree.ParseText(File.ReadAllText(f), Parse, f)).ToList();
            comp = CSharpCompilation.Create("core", trees, refs, new CSharpCompilationOptions(OutputKind.DynamicallyLinkedLibrary));
            var classes = StateClasses(comp);
            int changed = 0;
            foreach (var tree in trees.Where(t => targets.Contains(t.FilePath)))
            {
                var fixer = new Fixer(comp.GetSemanticModel(tree), classes);
                fixer.Visit(tree.GetRoot());
                if (fixer.Changes.Count == 0) continue;
                var text = tree.GetText().WithChanges(fixer.Changes.OrderBy(c => c.Span.Start));
                File.WriteAllText(tree.FilePath, text.ToString());
                changed += fixer.Changes.Count;
            }
            Console.Error.WriteLine($"pass {pass}: {changed} fixes");
            if (changed == 0) break;
        }
        var missing = new SortedDictionary<string, int>(StringComparer.Ordinal);
        int errors = 0;
        foreach (var d in comp.GetDiagnostics().Where(d => d.Severity == DiagnosticSeverity.Error && d.Location.IsInSource && targets.Contains(d.Location.SourceTree.FilePath)).OrderBy(d => d.Location.SourceTree.FilePath).ThenBy(d => d.Location.SourceSpan.Start))
        {
            if (d.Id == "CS0103") { var n = d.GetMessage().Split('\'')[1]; missing[n] = missing.GetValueOrDefault(n) + 1; continue; }
            var pos = d.Location.GetLineSpan().StartLinePosition;
            Console.WriteLine($"{Path.GetFileName(d.Location.SourceTree.FilePath)}:{pos.Line + 1}:{pos.Character + 1} {d.Id} {d.GetMessage()}");
            errors++;
        }
        Console.WriteLine($"{errors} errors; not declared yet: " + string.Join(" ", missing.Select(kv => kv.Key)));
        return 0;
    }

    // the state and config classes by their fields, for `new OBJ { … }` with no typed target
    static List<(INamedTypeSymbol type, HashSet<string> fields)> StateClasses(CSharpCompilation comp)
    {
        var list = new List<(INamedTypeSymbol, HashSet<string>)>();
        void walk(INamespaceSymbol ns)
        {
            foreach (var t in ns.GetTypeMembers())
                if (t.TypeKind == TypeKind.Class && !t.IsStatic && t.Locations.Any(l => l.IsInSource) && !t.Name.StartsWith("Cfg") && t.Name != "OBJ")
                    list.Add((t, new HashSet<string>(t.GetMembers().OfType<IFieldSymbol>().Where(f => !f.IsStatic).Select(f => f.Name))));
            foreach (var n in ns.GetNamespaceMembers()) walk(n);
        }
        walk(comp.GlobalNamespace);
        return list;
    }
}

sealed class Fixer : CSharpSyntaxWalker
{
    readonly SemanticModel m;
    readonly List<(INamedTypeSymbol type, HashSet<string> fields)> classes;
    public readonly List<TextChange> Changes = new List<TextChange>();
    readonly List<TextSpan> taken = new List<TextSpan>();

    public Fixer(SemanticModel model, List<(INamedTypeSymbol, HashSet<string>)> cls) { m = model; classes = cls; }

    void Change(SyntaxNode node, string text) => Change(node.Span, text);
    void Change(TextSpan span, string text)
    {
        if (taken.Any(t => t.OverlapsWith(span) || t.Contains(span) || span.Contains(t))) return;
        taken.Add(span);
        Changes.Add(new TextChange(span, text));
    }

    ITypeSymbol TypeOf(ExpressionSyntax e)
    {
        var t = m.GetTypeInfo(e).Type;
        return t == null || t.TypeKind == TypeKind.Error ? null : t;
    }
    static bool IsBool(ITypeSymbol t) => t?.SpecialType == SpecialType.System_Boolean;
    static bool IsNum(ITypeSymbol t) => t != null && (t.SpecialType == SpecialType.System_Double || t.SpecialType == SpecialType.System_Int32 || t.SpecialType == SpecialType.System_Single || t.SpecialType == SpecialType.System_UInt32 || t.SpecialType == SpecialType.System_Int64);
    static bool IsInt(ITypeSymbol t) => t != null && (t.SpecialType == SpecialType.System_Int32 || t.SpecialType == SpecialType.System_UInt32 || t.SpecialType == SpecialType.System_Int64);
    static bool IsDouble(ITypeSymbol t) => t?.SpecialType == SpecialType.System_Double;
    // double[] / string[] / List<double> / List<string>: what JsNum.Join takes
    static bool IsSeq(ITypeSymbol t)
    {
        ITypeSymbol el = t is IArrayTypeSymbol a ? a.ElementType
            : t is INamedTypeSymbol n && n.IsGenericType && n.Name == "List" && n.TypeArguments.Length == 1 ? n.TypeArguments[0] : null;
        return el != null && (el.SpecialType == SpecialType.System_Double || el.SpecialType == SpecialType.System_String);
    }
    static bool IsNullLit(ExpressionSyntax e) => e is LiteralExpressionSyntax l && l.IsKind(SyntaxKind.NullLiteralExpression) || e is IdentifierNameSyntax id && id.Identifier.Text == "UNDEF";
    static string Name(ITypeSymbol t) => t.ToDisplayString(SymbolDisplayFormat.MinimallyQualifiedFormat);

    static readonly HashSet<string> Predicates = new HashSet<string> { "Exists", "TrueForAll", "Find", "FindIndex", "FindAll", "RemoveAll", "FindLast", "FindLastIndex", "Any", "All", "Where", "Count", "First", "FirstOrDefault" };

    // does the code around e want a bool (as JavaScript's truthiness would)?
    bool BoolCtx(ExpressionSyntax e)
    {
        var p = e.Parent;
        switch (p)
        {
            case ParenthesizedExpressionSyntax pe: return BoolCtx(pe);
            case IfStatementSyntax s: return s.Condition == e;
            case WhileStatementSyntax s: return s.Condition == e;
            case DoStatementSyntax s: return s.Condition == e;
            case ForStatementSyntax s: return s.Condition == e;
            case ConditionalExpressionSyntax c: return c.Condition == e;
            case PrefixUnaryExpressionSyntax u: return u.IsKind(SyntaxKind.LogicalNotExpression);
            case BinaryExpressionSyntax b when b.IsKind(SyntaxKind.LogicalAndExpression): return true;
            case BinaryExpressionSyntax b when b.IsKind(SyntaxKind.LogicalOrExpression):
                return BoolCtx(b) || IsBool(TypeOf(b.Left == e ? b.Right : b.Left));
            case LambdaExpressionSyntax l when l.Body == e:
                return l.Parent is ArgumentSyntax larg && larg.Parent?.Parent is InvocationExpressionSyntax inv && inv.Expression is MemberAccessExpressionSyntax ma && Predicates.Contains(ma.Name.Identifier.Text);
            case ReturnStatementSyntax r: return IsBool(ReturnType(r));
            case ArrowExpressionClauseSyntax a: return IsBool(ReturnType(a));
            case AssignmentExpressionSyntax a when a.Right == e && a.IsKind(SyntaxKind.SimpleAssignmentExpression): return IsBool(TypeOf(a.Left));
            case EqualsValueClauseSyntax ev when ev.Parent is VariableDeclaratorSyntax vd && vd.Parent is VariableDeclarationSyntax decl && !decl.Type.IsVar:
                return IsBool(m.GetTypeInfo(decl.Type).Type);
        }
        return false;
    }

    ITypeSymbol ReturnType(SyntaxNode n)
    {
        for (var p = n.Parent; p != null; p = p.Parent)
        {
            if (p is LambdaExpressionSyntax || p is AnonymousMethodExpressionSyntax)
            {
                var sym = m.GetSymbolInfo(p).Symbol as IMethodSymbol;
                return sym?.ReturnType;
            }
            if (p is MethodDeclarationSyntax md) return md.ReturnType.ToString() == "RET" ? null : m.GetTypeInfo(md.ReturnType).Type;
            if (p is LocalFunctionStatementSyntax lf) return lf.ReturnType.ToString() == "RET" ? null : m.GetTypeInfo(lf.ReturnType).Type;
        }
        return null;
    }

    // the type the code around e wants (for literals that need one)
    ITypeSymbol Target(ExpressionSyntax e)
    {
        var p = e.Parent;
        switch (p)
        {
            case ParenthesizedExpressionSyntax pe: return Target(pe);
            case AssignmentExpressionSyntax asg when asg.Right == e: return TypeOf(asg.Left);
            case EqualsValueClauseSyntax ev when ev.Parent is VariableDeclaratorSyntax vd && vd.Parent is VariableDeclarationSyntax decl && !decl.Type.IsVar:
                return m.GetTypeInfo(decl.Type).Type;
            case EqualsValueClauseSyntax ev when ev.Parent is VariableDeclaratorSyntax vd && vd.Parent?.Parent is FieldDeclarationSyntax:
                return null;
            case ReturnStatementSyntax r: return ReturnType(r);
            case ArrowExpressionClauseSyntax arw: return ReturnType(arw);
            case BinaryExpressionSyntax cb when cb.IsKind(SyntaxKind.CoalesceExpression) && cb.Right == e: return TypeOf(cb.Left);
            case ConditionalExpressionSyntax c when c.Condition != e:
                return TypeOf(c.WhenTrue == e ? c.WhenFalse : c.WhenTrue) ?? Target(c);
            case ExpressionElementSyntax el when el.Parent is CollectionExpressionSyntax ce:
                return ElementOf(Target(ce));
            case InitializerExpressionSyntax ie when ie.Parent is ObjectCreationExpressionSyntax oc && ie.IsKind(SyntaxKind.CollectionInitializerExpression):
                return ElementOf(TypeOf(oc));
            case ArgumentSyntax arg when arg.Parent is ArgumentListSyntax al && al.Parent is InvocationExpressionSyntax inv:
            {
                int i = al.Arguments.IndexOf(arg);
                if (inv.Expression is MemberAccessExpressionSyntax ma && (ma.Name.Identifier.Text == "Add" || ma.Name.Identifier.Text == "Insert" && i == 1))
                    return ElementOf(TypeOf(ma.Expression));
                var si = m.GetSymbolInfo(inv);
                var cands = si.Symbol != null ? new[] { si.Symbol } : si.CandidateSymbols.ToArray();
                var ts = cands.OfType<IMethodSymbol>().Where(ms => ms.Parameters.Length > i).Select(ms => ms.Parameters[i].Type).Distinct(SymbolEqualityComparer.Default).ToList();
                return ts.Count == 1 ? (ITypeSymbol)ts[0] : null;
            }
        }
        return null;
    }

    static ITypeSymbol ElementOf(ITypeSymbol t)
    {
        if (t is IArrayTypeSymbol at) return at.ElementType;
        if (t is INamedTypeSymbol nt && nt.IsGenericType && nt.TypeArguments.Length == 1) return nt.TypeArguments[0];
        return null;
    }

    public override void VisitPrefixUnaryExpression(PrefixUnaryExpressionSyntax node)
    {
        // !x on a number etc. is handled by the operand's bool context; `!!x` gets T on the inner one
        base.VisitPrefixUnaryExpression(node);
    }

    public override void DefaultVisit(SyntaxNode node) => base.DefaultVisit(node);

    public override void Visit(SyntaxNode node)
    {
        if (node is ExpressionSyntax e) FixExpr(e);
        base.Visit(node);
    }

    public override void VisitMethodDeclaration(MethodDeclarationSyntax node)
    {
        if (node.ReturnType.ToString() == "RET") FixRet(node.ReturnType, node.Body, node.ExpressionBody);
        FixParams(node.Identifier.Text, node.ParameterList, (SyntaxNode)node.Body ?? node.ExpressionBody);
        base.VisitMethodDeclaration(node);
    }

    // a parameter js2cs could only guess (double, object) that the body reads fields of: the type every call passes
    void FixParams(string method, ParameterListSyntax pl, SyntaxNode body)
    {
        if (body == null) return;
        for (int i = 0; i < pl.Parameters.Count; i++)
        {
            var p = pl.Parameters[i];
            var pt = p.Type?.ToString();
            if (pt != "double" && pt != "object") continue;
            var name = p.Identifier.Text;
            bool usedAsObject = body.DescendantNodes().OfType<MemberAccessExpressionSyntax>().Any(ma => ma.Expression is IdentifierNameSyntax id && id.Identifier.Text == name
                && m.GetSymbolInfo(ma).Symbol == null);
            if (!usedAsObject) continue;
            var seen = new HashSet<string>();
            var syms = new List<ITypeSymbol>();
            foreach (var tree in m.Compilation.SyntaxTrees)
            {
                var root = tree.GetRoot();
                SemanticModel sm = null;
                foreach (var inv in root.DescendantNodes().OfType<InvocationExpressionSyntax>())
                {
                    if (!(inv.Expression is IdentifierNameSyntax id && id.Identifier.Text == method) || inv.ArgumentList.Arguments.Count <= i) continue;
                    sm ??= m.Compilation.GetSemanticModel(tree);
                    var t = sm.GetTypeInfo(inv.ArgumentList.Arguments[i].Expression).Type;
                    seen.Add(t == null || t.TypeKind == TypeKind.Error ? "?" : Name(t));
                    if (t != null && t.TypeKind == TypeKind.Class && t.SpecialType != SpecialType.System_Object) syms.Add(t);
                }
            }
            seen.Remove("?"); seen.Remove("object");
            if (seen.Count == 1 && seen.First() != pt) Change(p.Type, seen.First());
            else if (seen.Count > 1 && syms.Count > 0)
            {   // the hero and a foe: the class both come from (Body)
                for (var b = syms[0].BaseType; b != null && b.SpecialType != SpecialType.System_Object; b = b.BaseType)
                    if (syms.All(t => { for (var x = t; x != null; x = x.BaseType) if (SymbolEqualityComparer.Default.Equals(x, b)) return true; return false; }))
                    { Change(p.Type, Name(b)); break; }
            }
        }
    }
    // for (const x of list) walks the array by index with its live length, and keeps the array it started on
    public override void VisitForEachStatement(ForEachStatementSyntax node)
    {
        if (TypeOf(node.Expression) is INamedTypeSymbol lt && lt.Name == "List")
        {
            var v = node.Identifier.Text; var l = "l_" + v; var i = "i_" + v;
            var take = $"var {node.Identifier} = {l}[{i}];";
            string body = node.Statement is BlockSyntax b
                ? "{ " + take + b.ToFullString().Trim().Substring(1)
                : "{ " + take + " " + node.Statement.ToString() + " }";
            Change(node, $"for (var ({l}, {i}) = ({node.Expression}, 0); {i} < {l}.Count; {i}++) {body}");
            return;
        }
        base.VisitForEachStatement(node);
    }

    // forEnemiesNear(s, x, y, r, e => { …; return false; }): false stops the walk, so every other way out says true
    public override void VisitInvocationExpression(InvocationExpressionSyntax node)
    {
        if (node.Expression is IdentifierNameSyntax id && id.Identifier.Text == "forEnemiesNear" && node.ArgumentList.Arguments.Count == 5
            && node.ArgumentList.Arguments[4].Expression is LambdaExpressionSyntax lam && lam.Body is BlockSyntax blk)
        {
            var rets = blk.DescendantNodes(n => !(n is LambdaExpressionSyntax || n is LocalFunctionStatementSyntax)).OfType<ReturnStatementSyntax>().ToList();
            if (rets.Any(r => r.Expression != null) && (rets.Any(r => r.Expression == null) || !(blk.Statements.LastOrDefault() is ReturnStatementSyntax)))
            {
                foreach (var r in rets.Where(r => r.Expression == null)) Change(r, "return true;");
                if (!(blk.Statements.LastOrDefault() is ReturnStatementSyntax)) Change(new TextSpan(blk.CloseBraceToken.SpanStart, 0), "return true; ");
                return;
            }
        }
        base.VisitInvocationExpression(node);
    }

    public override void VisitLocalDeclarationStatement(LocalDeclarationStatementSyntax node)
    {
        // var u = k => …: a lambda needs a delegate type; the port's small helpers take and give numbers
        var decl = node.Declaration;
        if (decl.Type.IsVar && decl.Variables.Count == 1 && decl.Variables[0].Initializer?.Value is LambdaExpressionSyntax lam)
        {
            int n = lam is SimpleLambdaExpressionSyntax ? 1 : ((ParenthesizedLambdaExpressionSyntax)lam).ParameterList.Parameters.Count;
            Change(decl.Type, "Func<" + string.Join(", ", Enumerable.Repeat("double", n + 1)) + ">");
        }
        // var best = null: the type of what is put in it later
        if (decl.Type.IsVar && decl.Variables.Count == 1 && decl.Variables[0].Initializer?.Value is ExpressionSyntax nv && IsNullLit(nv))
        {
            var name = decl.Variables[0].Identifier.Text;
            var body = node.Ancestors().FirstOrDefault(a => a is MethodDeclarationSyntax || a is LocalFunctionStatementSyntax || a is LambdaExpressionSyntax);
            var t = body?.DescendantNodes().OfType<AssignmentExpressionSyntax>()
                .Where(a => a.Left is IdentifierNameSyntax id && id.Identifier.Text == name && !IsNullLit(a.Right))
                .Select(a => TypeOf(a.Right)).FirstOrDefault(x => x != null);
            if (t != null)
            {
                if (IsNum(t)) Change(node, $"double {name} = double.NaN;");
                else Change(decl.Type, Name(t));
            }
        }
        base.VisitLocalDeclarationStatement(node);
    }

    public override void VisitLocalFunctionStatement(LocalFunctionStatementSyntax node)
    {
        var st = node.Modifiers.FirstOrDefault(t => t.IsKind(SyntaxKind.StaticKeyword));
        if (st != default) Change(TextSpan.FromBounds(st.SpanStart, st.GetNextToken().SpanStart), "");
        if (node.ReturnType.ToString() == "RET") FixRet(node.ReturnType, node.Body, node.ExpressionBody);
        base.VisitLocalFunctionStatement(node);
    }

    void FixRet(TypeSyntax ret, BlockSyntax body, ArrowExpressionClauseSyntax arrow)
    {
        var exprs = new List<ExpressionSyntax>();
        if (arrow != null) exprs.Add(arrow.Expression);
        if (body != null)
            exprs.AddRange(body.DescendantNodes(n => !(n is LambdaExpressionSyntax || n is LocalFunctionStatementSyntax)).OfType<ReturnStatementSyntax>().Where(r => r.Expression != null).Select(r => r.Expression));
        if (exprs.Count == 0) { Change(ret, "void"); return; }
        // return [vx, vy]: the foes' moves give a velocity
        static bool pair(ExpressionSyntax x) => x is CollectionExpressionSyntax c && c.Elements.Count == 2
            || x is ConditionalExpressionSyntax q && pair(q.WhenTrue) && pair(q.WhenFalse) || x is ParenthesizedExpressionSyntax p && pair(p.Expression);
        if (exprs.All(pair)) { Change(ret, "(double, double)"); return; }
        var types = new List<ITypeSymbol>();
        bool nullish = false;
        foreach (var x in exprs)
        {
            if (IsNullLit(x)) { nullish = true; continue; }
            var t = TypeOf(x);
            if (t == null) return;
            types.Add(t);
        }
        if (types.Count == 0) return;
        ITypeSymbol pick = types[0];
        if (nullish && types.All(t => t.TypeKind == TypeKind.Struct && !IsNum(t) && !IsBool(t))) return;
        if (types.All(IsNum)) pick = types.FirstOrDefault(IsDouble) ?? types[0];
        else if (types.Any(t => !SymbolEqualityComparer.Default.Equals(t, pick))) { if (types.All(t => IsBool(t))) pick = types[0]; else return; }
        if (nullish && IsNum(pick)) pick = m.Compilation.GetSpecialType(SpecialType.System_Double);
        Change(ret, IsInt(pick) && types.Any(IsDouble) ? "double" : Name(pick));
    }

    void FixExpr(ExpressionSyntax e)
    {
        switch (e)
        {
            case ObjectCreationExpressionSyntax oc when oc.Type.ToString() == "OBJ":
            {
                var t = Target(oc);
                if (t == null || t.SpecialType == SpecialType.System_Object)
                {
                    var keys = oc.Initializer?.Expressions.OfType<AssignmentExpressionSyntax>().Select(a => a.Left.ToString().TrimStart('@')).ToList() ?? new List<string>();
                    var fits = classes.Where(c => keys.All(c.fields.Contains)).OrderBy(c => c.fields.Count).ToList();
                    if (fits.Count == 0 || fits.Count > 1 && fits[1].fields.Count == fits[0].fields.Count) return;
                    t = fits[0].type;
                }
                if (t is INamedTypeSymbol && t.TypeKind == TypeKind.Class) Change(oc.Type, Name(t));
                return;
            }
            case CollectionExpressionSyntax ce:
            {
                var t = Target(ce);
                var items = string.Join(", ", ce.Elements.Select(x => x.ToString()));
                if (t == null)
                {
                    // var xs = [ … ]: a list of the first item's type, or of what xs.Add gets later
                    if (ce.Parent is EqualsValueClauseSyntax ev && ev.Parent is VariableDeclaratorSyntax vd && vd.Parent is VariableDeclarationSyntax decl && decl.Type.IsVar)
                    {
                        ITypeSymbol el = ce.Elements.OfType<ExpressionElementSyntax>().Select(x => TypeOf(x.Expression)).FirstOrDefault();
                        if (el == null && ce.Elements.Count == 0)
                        {
                            var scope = vd.Ancestors().FirstOrDefault(a => a is BlockSyntax);
                            var add = scope?.DescendantNodes().OfType<InvocationExpressionSyntax>().FirstOrDefault(i => i.Expression is MemberAccessExpressionSyntax ma && ma.Name.Identifier.Text == "Add" && ma.Expression.ToString() == vd.Identifier.Text && i.ArgumentList.Arguments.Count == 1);
                            if (add != null) el = TypeOf(add.ArgumentList.Arguments[0].Expression);
                        }
                        if (el == null) return;
                        if (IsInt(el)) el = m.Compilation.GetSpecialType(SpecialType.System_Double);
                        Change(ce, $"new List<{Name(el)}>" + (items.Length > 0 ? " { " + items + " }" : "()"));
                    }
                    return;
                }
                if (t is INamedTypeSymbol tt && tt.IsTupleType) Change(ce, $"({items})");
                else if (t is IArrayTypeSymbol at) Change(ce, $"new {Name(at.ElementType)}[] {{ {items} }}");
                else if (t is INamedTypeSymbol nt && nt.IsGenericType) Change(ce, $"new {Name(nt)}" + (items.Length > 0 ? " { " + items + " }" : "()"));
                return;
            }
            case InitializerExpressionSyntax ie when ie.IsKind(SyntaxKind.CollectionInitializerExpression) && ie.Parent is AssignmentExpressionSyntax a && a.Right == ie && ie.Expressions.Count == 0:
            {
                var t = TypeOf(a.Left);
                if (t != null) Change(ie, $"new {Name(t)}()");
                return;
            }
            case BinaryExpressionSyntax b when b.IsKind(SyntaxKind.EqualsExpression) || b.IsKind(SyntaxKind.NotEqualsExpression):
            {
                ExpressionSyntax other = IsNullLit(b.Right) ? b.Left : IsNullLit(b.Left) ? b.Right : null;
                if (other != null && IsDouble(TypeOf(other)))
                {
                    Change(b, (b.IsKind(SyntaxKind.NotEqualsExpression) ? "!" : "") + $"double.IsNaN({other})");
                    return;
                }
                break;
            }
            case BinaryExpressionSyntax b when b.IsKind(SyntaxKind.LogicalOrExpression) && !BoolCtx(b):
            {
                var l = TypeOf(b.Left); var r = TypeOf(b.Right);
                if (l != null && l.IsReferenceType && b.Right is CollectionExpressionSyntax) { Change(b, $"({b.Left} ?? {b.Right})"); return; }
                if (l == null || r == null || IsBool(l) && IsBool(r)) break;
                if (IsNum(l) && IsNum(r) || l.SpecialType == SpecialType.System_String && r.SpecialType == SpecialType.System_String) { Change(b, $"Or({b.Left}, {b.Right})"); return; }
                if (l.IsReferenceType && r.IsReferenceType) { Change(b, $"({b.Left} ?? {b.Right})"); return; }
                break;
            }
            case BinaryExpressionSyntax b when b.IsKind(SyntaxKind.AddExpression):
            {
                // "a" + x: JavaScript's number to string, not .NET's (culture, digits)
                var l = TypeOf(b.Left); var r = TypeOf(b.Right);
                bool ls = l?.SpecialType == SpecialType.System_String, rs = r?.SpecialType == SpecialType.System_String;
                if (ls && IsDouble(r)) { Change(b.Right, $"JsNum.ToString({b.Right})"); return; }
                if (rs && IsDouble(l)) { Change(b.Left, $"JsNum.ToString({b.Left})"); return; }
                // an array or a list in a string: JavaScript joins its items with commas; a bool is "true"/"false"
                if (ls && IsSeq(r)) { Change(b.Right, $"JsNum.Join({b.Right})"); return; }
                if (rs && IsSeq(l)) { Change(b.Left, $"JsNum.Join({b.Left})"); return; }
                if (ls && IsBool(r)) { Change(b.Right, $"JsNum.ToString({b.Right})"); return; }
                if (rs && IsBool(l)) { Change(b.Left, $"JsNum.ToString({b.Left})"); return; }
                break;
            }
            case BinaryExpressionSyntax b when b.IsKind(SyntaxKind.CoalesceExpression) && IsDouble(TypeOf(b.Left)):
                Change(b, $"Nz({b.Left}, {b.Right})");
                return;
            case BinaryExpressionSyntax b when b.IsKind(SyntaxKind.DivideExpression):
            {
                if (IsInt(TypeOf(b.Left)) && IsInt(TypeOf(b.Right))) { Change(b.Left, $"(double){Paren(b.Left)}"); return; }
                break;
            }
            case AssignmentExpressionSyntax a when a.IsKind(SyntaxKind.SimpleAssignmentExpression) && a.Left is MemberAccessExpressionSyntax cm && cm.Name.Identifier.Text == "Count"
                && TypeOf(cm.Expression) is INamedTypeSymbol ct && ct.Name == "List" && a.Parent is ExpressionStatementSyntax:
                Change(a, $"{cm.Expression}.RemoveRange({Int(a.Right)}, {cm.Expression}.Count - {Int(a.Right)})");
                return;
            case AssignmentExpressionSyntax a when a.IsKind(SyntaxKind.SimpleAssignmentExpression) && IsNullLit(a.Right):
            {
                var t = TypeOf(a.Left);
                if (IsDouble(t)) { Change(a.Right, "double.NaN"); return; }
                if (t != null && t.IsReferenceType && a.Right.ToString() == "UNDEF") { Change(a.Right, "null"); return; }
                break;
            }
            case InvocationExpressionSyntax inv when inv.Expression is MemberAccessExpressionSyntax ma && ma.Name.Identifier.Text == "sort" && inv.ArgumentList.Arguments.Count == 1
                && inv.ArgumentList.Arguments[0].Expression is ParenthesizedLambdaExpressionSyntax pl && pl.ExpressionBody != null:
                Change(inv, $"StableSort({ma.Expression}, {pl.ParameterList} => Cmp({pl.ExpressionBody}))");
                return;
            case InvocationExpressionSyntax inv when inv.Expression is MemberAccessExpressionSyntax ma && ma.Name.Identifier.Text == "splice" && inv.ArgumentList.Arguments.Count == 2
                && inv.ArgumentList.Arguments[1].ToString() == "1" && inv.Parent is ExpressionStatementSyntax:
                Change(inv, $"{ma.Expression}.RemoveAt({Int(inv.ArgumentList.Arguments[0].Expression)})");
                return;
            case InvocationExpressionSyntax inv when inv.Expression is MemberAccessExpressionSyntax ma && ma.Name.Identifier.Text == "slice" && inv.ArgumentList.Arguments.Count == 0
                && TypeOf(ma.Expression) is INamedTypeSymbol lt && lt.Name == "List":
                Change(inv, $"new {Name(lt)}({ma.Expression})");
                return;
            case InvocationExpressionSyntax inv when inv.Expression is MemberAccessExpressionSyntax ma && ma.Name.Identifier.Text == "Contains" && inv.ArgumentList.Arguments.Count == 1
                && TypeOf(ma.Expression) is IArrayTypeSymbol:
                Change(inv, $"Has({ma.Expression}, {inv.ArgumentList.Arguments[0]})");
                return;
            case InvocationExpressionSyntax inv when inv.Expression is MemberAccessExpressionSyntax ma && ma.Name.Identifier.Text == "map" && TypeOf(ma.Expression) is INamedTypeSymbol nt && nt.Name == "List":
                Change(ma.Name, "ConvertAll");
                return;
        }
        // truthiness
        if (BoolCtx(e) && !(e is ParenthesizedExpressionSyntax))
        {
            var t = TypeOf(e);
            if (t != null && !IsBool(t) && !(e is BinaryExpressionSyntax bb && (bb.IsKind(SyntaxKind.LogicalAndExpression) || bb.IsKind(SyntaxKind.LogicalOrExpression))))
                Change(e, $"T({e})");
        }
    }

    string Int(ExpressionSyntax e) => IsInt(TypeOf(e)) ? e.ToString() : $"(int){Paren(e)}";

    static string Paren(ExpressionSyntax e) => e is IdentifierNameSyntax || e is MemberAccessExpressionSyntax || e is InvocationExpressionSyntax || e is LiteralExpressionSyntax || e is ParenthesizedExpressionSyntax || e is ElementAccessExpressionSyntax ? e.ToString() : $"({e})";
}
