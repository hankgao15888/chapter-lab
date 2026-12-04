# Chapter Lab 云端桌宠 AI

启用后，登录学员可在手机、平板和电脑的网页内框选题目。默认「题目快解」使用 Llama 3.2 11B Vision；可把困难题切换到「难题详解」使用千问 3.8 27B。电脑可切回原来的本机 AI。两档都按原题小问返回具体步骤、英文作答和中文原因、知识点。

1. 双击 `Setup-Chapter-Lab-Cloud-AI.cmd`，阅读 [Meta 使用条款](https://developers.cloudflare.com/workers-ai/models/llama-3.2-11b-vision-instruct/)，按提示确认并登录现有 Cloudflare 账号。使用 Workers Free，不要启用付费计划。脚本会用 Wrangler 的登录凭证请求一次 Llama 授权、检查两档模型能否返回内容，再部署独立 AI Worker。它无需百炼 API Key，也不修改文件同步 Worker。
2. 脚本会打印一个公开的 `workers.dev` 地址。核对该地址的 `/health` 为 `ready: true, version: 2`，再将其 HTTPS origin 填入 `docs/pet-cloud-config.js`。配置为空时，线上桌宠继续使用原有本机 AI。
3. 用已归档的测试学员账号，在预览或正式来源实测登录、触屏框选、普通题与复杂图表、后台轮询和限流。确认手机所在网络能访问该 Worker。没有真实模型验证前，不将合成测试视为上线验收。

如果登录页在电脑网络上打不开，保持启动窗口开启，在手机上用移动数据打开窗口里的设备授权网址，输入短码并确认。短码不要发给别人。命令 `node setup-cloud-ai.mjs --check-network` 可单独检查 npm、Cloudflare API 和授权页，不登录、不调用模型、不部署。

服务端核对学员密码后发放 12 小时会话，密码不保存或交给模型。新注册的账号要等归档后再登录使用云端 AI。每个账号同时只能提交一道题，默认每天最多 8 道，其中详解最多 2 道。全站按快解 85 单位、详解 650 单位从 9,000 的预算中预留用量（这是应用估算，Cloudflare 按实际用量限制）；取消不返还额度。北京时间上午 8 点重置。[Cloudflare 计费与免费计划上限](https://developers.cloudflare.com/workers-ai/platform/pricing/)

队列截图在交给模型前从暂存区删除，未处理截图和已生成解析最多暂存 1 小时。浏览器仅把学员确认的截图和题目文字发送给云端 AI。已核对解析直接从 `docs/pet-reviewed.js` 读取，不调用模型。维护者应对照原题及评分标准，再按题库的精确 ID 添加原创逐步解法；只提交公开题库的已核对结果，不采集或发布学员的截图、私有 PDF 或普通 AI 回答。

验证：`npm ci` 后运行 `node test.mjs`。测试使用合成账号和模拟 Cloudflare AI，不消耗额度。
