/// <reference types="vite/client" />

/** Versão do package.json, injetada no build (vite.config.ts). */
declare const __APP_VERSION__: string;

/** Versões locais presentes em public/dados/ no ambiente local (vite.config.ts). */
declare const __VERSOES_LOCAIS__: readonly string[];
