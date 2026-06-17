import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';

const isProduction = process.env.NODE_ENV === 'production';

export default {
  input: 'src/index.ts',
  output: {
    name: 'SmartFormValidator',
    format: process.env.FORMAT || 'umd',
    file: process.env.FILE || 'dist/index.js',
    sourcemap: true,
    globals: {},
    exports: 'named'
  },
  plugins: [
    resolve(),
    commonjs(),
    typescript({
      tsconfig: './tsconfig.json',
      declaration: false,
      declarationDir: undefined
    }),
    isProduction && terser({
      format: {
        comments: false
      }
    })
  ].filter(Boolean),
  external: []
};
