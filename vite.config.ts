import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({
  define: { __VERZE__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) ?? 'místní sestavení') },
  plugins: [viteSingleFile()],
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
} as any)
