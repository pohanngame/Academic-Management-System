import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

export default defineConfig({
  plugins: [
    vue(),
    // ElMessage / ElMessageBox 等服务式 API 的按需导入
    AutoImport({ resolvers: [ElementPlusResolver()], dts: false }),
    // el-* 组件与 v-loading 等指令的按需注册
    Components({ resolvers: [ElementPlusResolver()], dts: false })
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  }
})
