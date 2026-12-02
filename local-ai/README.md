# Chapter Lab 本地桌宠 AI（Windows x64）

1. 安装 [Node.js 22 或更高版本](https://nodejs.org/)（已有则跳过）。
2. 解压启动器 ZIP，双击 `Start-Chapter-Lab-AI.cmd`。第一次会从官方来源下载约 1.6 GB 的模型和运行组件，并校验文件。之后会复用下载好的文件。
3. 等窗口显示 READY，保持窗口打开。用桌面 Edge 或 Chrome 打开 [Chapter Lab](https://hankgao15888.github.io/chapter-lab/?v=1.30.1)，登录后点击桌宠 →「检查本机 AI」。若网站提示允许访问本机网络，选择允许。
4. 点「框选网站题目」，检查预览，再点「开始解题」。每次只框一道题，包含题干、图表和所需条件。关掉启动窗口或按 Ctrl+C 可停止服务。

模型是 [Qwen3-VL 2B Instruct](https://huggingface.co/Qwen/Qwen3-VL-2B-Instruct-GGUF)，通过 [llama.cpp](https://github.com/ggml-org/llama.cpp) 在电脑上推理。启动后解题不需要外部 AI 服务，不需要 API 密钥。Chapter Lab 的登录和题库下载仍照常联网。轻量模型可能漏读图表或算错，复杂题可逐小问选择。

浏览器只向本机 127.0.0.1 发送截图与可用的题目文字。连接服务只允许 Chapter Lab 的网站来源；它不接收文件路径、任意图片网址或工具指令，也不保存截图、解法或登录信息。另一台电脑需要单独运行启动器。

新版解题搭档采用「先看思路 → 具体解法 → 用到的知识点」的讲题方式。更新时关闭原启动窗口，再用新版文件启动。保留原来的 runtime 文件夹即可复用模型，无需重新下载。

计算题会写出公式、代入、中间结果与原因；解释题先用英文作答，再用中文说明原因。
