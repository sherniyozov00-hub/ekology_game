import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Hammasi bitta index.html ga yig'iladi: brauzerda ham, Capacitor ilovasida ham bir xil ishlaydi.
export default defineConfig({ base: './', plugins: [viteSingleFile()] });
