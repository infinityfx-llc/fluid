import { posix } from 'node:path';
import { preProcessFile } from 'typescript';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import terser from '@rollup/plugin-terser';
import del from 'rollup-plugin-delete';
import typescript from '@rollup/plugin-typescript';
import preserveDirectives from 'rollup-plugin-preserve-directives';
import { preserveShebangs } from 'rollup-plugin-preserve-shebangs';

// Resolve declaration imports against the emitted files, independent of the JS bundle layout.
const declarationPaths = {
    name: 'declaration-paths',
    generateBundle(_, bundle) {
        for (const asset of Object.values(bundle)) {
            if (asset.type !== 'asset' || !asset.fileName.endsWith('.d.ts') || typeof asset.source !== 'string') continue;

            const directory = posix.dirname(asset.fileName);
            // Work backwards to preserve the offsets of earlier imports.
            for (const { fileName, end } of preProcessFile(asset.source).importedFiles.reverse()) {
                if (!fileName.startsWith('.')) continue;

                const target = posix.join(directory, fileName);
                const suffix = ['', '/index'].find(part => bundle[target + part + '.d.ts']);
                if (suffix !== undefined) {
                    asset.source = asset.source.slice(0, end + 1) + suffix + '.js' + asset.source.slice(end + 1);
                }
            }
        }
    }
};

const plugins = [
    process.env.NODE_ENV === 'production' ? del({
        targets: 'dist/**'
    }) : undefined,
    resolve(),
    commonjs(),
    typescript({
        tsconfig: './tsconfig.json'
    }),
    declarationPaths,
    process.env.NODE_ENV === 'production' ? terser({ compress: { directives: false } }) : undefined,
    preserveShebangs(),
    preserveDirectives()
];

const external = ['react', /react\-dom/, /react\/jsx\-runtime/, /@infinityfx\/lively/, 'tslib', /react\-icons/, 'glob'];
const onwarn = (msg, handler) => {
    if (msg.code === 'THIS_IS_UNDEFINED') return;
    if (msg.code === 'MODULE_LEVEL_DIRECTIVE') return;

    handler(msg);
};

export default [
    {
        input: ['src/index.ts', 'src/hooks.ts', 'src/css.ts', 'bin/cli.ts'],
        external,
        output: {
            dir: 'dist',
            format: 'es',
            sourcemap: false,
            preserveModules: true,
            preserveModulesRoot: 'src'
        },
        plugins,
        onwarn
    },
    {
        input: ['src/utils.ts'],
        external,
        output: [
            {
                file: 'dist/utils.mjs',
                format: 'es',
                sourcemap: false
            },
            {
                file: 'dist/utils.cjs',
                format: 'cjs',
                sourcemap: false
            }
        ],
        plugins: [
            resolve(),
            commonjs(),
            typescript({
                tsconfig: './tsconfig.json'
            }),
            declarationPaths,
            terser({ compress: { directives: false } }),
        ],
        onwarn
    }
]