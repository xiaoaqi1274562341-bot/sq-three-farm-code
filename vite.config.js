import { defineConfig } from "vite";
import { visualizer } from "rollup-plugin-visualizer";
export default defineConfig({
    plugins: [
        // ... 其他插件
        visualizer({
            open: true,  //注意这里要设置为true，否则无效
            filename: "stats.html", //分析图生成的文件名
            gzipSize: true, // 收集 gzip 大小并将其显示
            brotliSize: true, // 收集 brotli 大小并将其显示
        }),
    ],
    build: {
        rollupOptions: {
            output: {
                manualChunks(id) {
                    console.log(id);

                    if (id.includes('node_modules')) {
                        if (id.includes('three')) {
                            return 'three';
                        }
                        if (id.includes('gsap')) {
                            return 'gsap';
                        }
                        if (id.includes('howler')) {
                            return 'howler';
                        }
                        return 'vendor';
                    }
                    if (id.includes('src/')) {
                        return 'app';
                    }
                },
            },
        },
    }
});