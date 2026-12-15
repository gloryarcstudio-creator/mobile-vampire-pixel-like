// What render.js writes onto the simulation's objects for itself: internal, so the state dumps of the parity checks
// (public fields only) never see them.
using System.Collections.Generic;

#pragma warning disable IDE1006
namespace Twilight.Core
{
    public sealed partial class Fx
    {
        internal bool seen;                        // a death the renderer has already broken into chunks
        internal List<List<double[]>> lines;       // a hammer blow's cracks, made the first time they are drawn
    }
}
