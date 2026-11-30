import { Config } from "@remotion/cli/config";

// Use the GPU through ANGLE (needed for three.js on Windows) and write JPEG frames.
Config.setChromiumOpenGlRenderer("angle");
Config.setVideoImageFormat("jpeg");
