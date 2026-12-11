// Every effect, with the options it needs.
const image = { src: "/demo-spheres.png" };

export const effects: Record<string, Record<string, unknown>> = {
  ShaderGradient: {},
  Aurora: {},
  DotGrid: {},
  LiquidMetal: {},
  Particles: {},
  MeshGradient: {},
  Silk: {},
  Caustics: {},
  ContourLines: {},
  Starfield: {},
  Voronoi: {},
  GridFloor: {},
  InkSmoke: {},
  LightRays: {},
  Plasma: {},
  Clouds: {},
  Waves: {},
  Fireflies: {},
  SpotlightCard: {},
  BorderBeam: {},
  ShaderButton: {},
  ImageDistortion: image,
  TiltCard: image,
  HoloCard: image,
  LensImage: image,
  HalftoneImage: image,
  PixelImage: image,
  GlitchImage: image,
  DitherImage: image,
  AsciiImage: image,
  DuotoneImage: image,
  FogImage: image,
  KaleidoscopeImage: image,
  ScrollImage: image,
  RippleImage: image,
  RainImage: image,
  PageCurl: { ...image, underSrc: "/demo-alt.png" },
  ImageReveal: { ...image, revealSrc: "/demo-alt.png" },
  ImageTransition: { images: ["/demo.png", "/demo-spheres.png"] },
  ShaderText: { text: "Glimmer" },
  DissolveText: { text: "Glimmer", progress: 1 },
  CursorTrail: {},
};

/** Core functions that make effects, rather than being one. */
export const builders = ["Background", "ImageEffect", "TiltEffect"];

/** aurora-borealis from AuroraBorealis. */
export const kebab = (name: string) => name.replace(/(?!^)[A-Z]/g, (c) => `-${c}`).toLowerCase();
