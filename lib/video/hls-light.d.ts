// hls.js ships types for its main entry only; the light build has the same API
// minus features this site does not use (subtitles, alt audio, DRM).
declare module "hls.js/light" {
  export * from "hls.js";
  export { default } from "hls.js";
}
