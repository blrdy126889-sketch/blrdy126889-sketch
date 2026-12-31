<div align="center">
  <picture>
    <source media="(max-width: 700px)" srcset="./cover-mobile.svg" />
    <img src="./cover.svg" alt="BlrDy · 在逻辑与想象之间，认真做一些有温度的东西" width="100%" />
  </picture>
</div>

<p align="center"><strong>2027 届计算机科学与技术本科生 · 求职方向：AI 应用后端开发</strong></p>

<p align="center">
  <a href="#about">关于我</a>　·　
  <a href="#works">代表作品</a>　·　
  <a href="#skills">技术与实践</a>　·　
  <a href="#more">更多作品与文字</a>
</p>

<br />

我喜欢把一个模糊的问题，做成能运行、能解释、也能被人使用的系统。现在最关注的是 AI 能力进入真实应用后的后端工作：**怎样找回有用的上下文，怎样让答案回到来源，怎样在调用失败时保持服务可靠。**

在这里，我放了三件作品和一些技术笔记。它们也是我向你介绍自己的方式。

<div align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="./assets/thread-still.svg" />
    <img src="./assets/thread.gif" width="100%" alt="圆点沿细线缓慢移动，停在每朵花的花心时花瓣依次舒展" />
  </picture>
</div>

<a name="about"></a>
## 关于我

我正在读计算机科学与技术，做过后端开发实习，也持续做 AI 应用和信息检索相关的项目。实习中的体感答题系统涉及从姿势识别到题库、成绩与权限的完整链路；另外两件作品让我继续处理 RAG、向量检索、异步任务和可追溯的问答。

我愿意处理系统里那些不太显眼、却会影响使用体验的部分：数据如何流转，失败后怎样恢复，不同用户的信息如何隔离，生成的回答能否找到依据。界面和文字同样重要，因为它们决定了这些能力最终如何被理解。

<a name="works"></a>
## 代表作品

三件作品分别来自交互、个人记录和知识检索。我把可以核对的实现写在图片下方，点击图片可以直接进入仓库。

<details>
<summary>先看三件作品的速览</summary>

<!-- projects:start -->

**[体感答题 · Motion Quiz ↗](https://github.com/blrdy126889-sketch/Motion-Controlled-Quiz-System)**　摄像头识别用户录入的姿势，让身体动作完成选项选择与答题；Flask 管理题库、成绩与用户。

**[心栖地 · MindHaven ↗](https://github.com/blrdy126889-sketch/mindhaven)**　情绪日记留下当下的线索，RAG 找回过往记录中的相关片段，CBT 式提问让下一次对话有上下文。

**[制度文档智能检索与问答 ↗](https://github.com/blrdy126889-sketch/Smart-Search-and-Q-A-for-System-Documents)**　关键词与语义检索一起定位原文，流式回答附上引用，让每个答案都能被核对。

<!-- projects:end -->

</details>

### 01 / 体感答题 · Motion Quiz

**后端开发实习项目 · Python / Flask / MediaPipe**

<a href="https://github.com/blrdy126889-sketch/Motion-Controlled-Quiz-System"><img src="./assets/motion-quiz-art.jpg" width="100%" alt="连续的手部动作伸向几张几何纸片，表现以姿势选择答案" /></a>

<p align="right"><sub>作品意象图 · 点击查看项目</sub></p>

这个系统让用户先录入自己的姿势，再通过摄像头识别动作来选择答案。与普通答题页面相比，它需要同时处理实时识别、动作到选项的映射，以及题库和成绩的后端流程。

我在项目中围绕姿势匹配和服务端功能展开开发：前端用 MediaPipe Pose Landmarker 获取骨骼点，后端用 Flask 提供用户、题库、答题和成绩接口。这个经历让我同时考虑交互是否自然、系统是否稳定。

**[查看仓库与运行说明 ↗](https://github.com/blrdy126889-sketch/Motion-Controlled-Quiz-System)**

<details>
<summary>展开实现细节 · 姿势匹配与题库服务</summary>

- 支持录入个人姿势样本，并把识别结果映射到答题选项。
- 后端提供认证、用户、题库、答题和成绩接口，记录得分与历史成绩。
- 项目仓库附有本地运行方式和所需的摄像头授权说明。

</details>

<br />

### 02 / 心栖地 · MindHaven

**AI 应用后端项目 · Spring Boot / Milvus / RAG**

<a href="https://github.com/blrdy126889-sketch/mindhaven"><img src="./assets/mindhaven-art.jpg" width="100%" alt="手绘风格的女孩在纸本上写字，纸页与线条连接起回忆" /></a>

<p align="right"><sub>作品意象图 · 点击查看项目</sub></p>

心栖地把情绪日记、历史对话和当前交流连接起来。新的对话出现时，系统会检索相关记录，为回应提供上下文；CBT 式提问帮助使用者整理思路。

我在这个项目里重点处理“记忆怎样被可靠地找回来”：使用 Milvus 做日记语义检索，用用户条件隔离检索范围，并通过 Redis 缓存与 RabbitMQ 异步处理减少重复工作。对我来说，AI 应用后端的价值就在这些细节里：让模型拿到合适的上下文，也让数据按预期流动。

**[查看仓库与实现 ↗](https://github.com/blrdy126889-sketch/mindhaven)**

<details>
<summary>展开实现细节 · 记忆检索与异步处理</summary>

- 日记和历史内容进入语义检索链路，相关片段被放回当前对话。
- 向量检索按用户范围过滤；热点查询使用缓存，向量化任务异步处理。
- 后端同时处理对话、日记、用户数据与服务接口。

</details>

<br />

### 03 / 制度文档智能检索与问答

**RAG 检索项目 · Spring Boot / Vue 3 / 混合检索**

<a href="https://github.com/blrdy126889-sketch/Smart-Search-and-Q-A-for-System-Documents"><img src="./assets/document-search-art.jpg" width="100%" alt="一张线索纸片与层叠文档由细线相连，象征从问题回到原文" /></a>

<p align="right"><sub>作品意象图 · 点击查看项目</sub></p>

面对制度文档，难点常常是确认答案究竟来自哪一页。这个项目让关键词检索和语义检索并行找原文，再用检索到的内容支持流式问答，并在回答里标注引用。

我关注的不只是“能答出来”，还有“答完之后能不能核对”。因此系统同时处理文档上传、切片与检索，也保留分类、审核、版本和权限流程，让进入知识库的内容有清楚的来路。

**[查看仓库与系统说明 ↗](https://github.com/blrdy126889-sketch/Smart-Search-and-Q-A-for-System-Documents)**

<details>
<summary>展开实现细节 · 双路检索与来源引用</summary>

- BM25 关键词检索与语义向量检索双路召回，融合后提供问答上下文。
- SSE 流式返回回答，并用引用标记连接到文档原文。
- 文档管理覆盖上传、审核、版本和分类权限。

</details>

<a name="skills"></a>
## 技术与实践

<p><strong>后端服务</strong><br />
  <img src="./assets/tech-badges/backend-java.svg" alt="后端服务：Java" />
  <img src="./assets/tech-badges/backend-spring-boot.svg" alt="后端服务：Spring Boot" />
  <img src="./assets/tech-badges/backend-python.svg" alt="后端服务：Python" />
  <img src="./assets/tech-badges/backend-flask.svg" alt="后端服务：Flask" />
  <img src="./assets/tech-badges/backend-rest-api.svg" alt="后端服务：REST API" />
</p>

<p><strong>AI 应用与检索</strong><br />
  <img src="./assets/tech-badges/ai-rag.svg" alt="AI 应用与检索：RAG" />
  <img src="./assets/tech-badges/ai-embedding.svg" alt="AI 应用与检索：Embedding" />
  <img src="./assets/tech-badges/ai-milvus.svg" alt="AI 应用与检索：Milvus" />
  <img src="./assets/tech-badges/ai-bm25.svg" alt="AI 应用与检索：BM25" />
  <img src="./assets/tech-badges/ai-sse.svg" alt="AI 应用与检索：SSE" />
</p>

<p><strong>数据与工程</strong><br />
  <img src="./assets/tech-badges/data-mysql.svg" alt="数据与工程：MySQL" />
  <img src="./assets/tech-badges/data-redis.svg" alt="数据与工程：Redis" />
  <img src="./assets/tech-badges/data-rabbitmq.svg" alt="数据与工程：RabbitMQ" />
  <img src="./assets/tech-badges/data-docker.svg" alt="数据与工程：Docker" />
  <img src="./assets/tech-badges/data-git.svg" alt="数据与工程：Git" />
</p>

<p><strong>前端协作</strong><br />
  <img src="./assets/tech-badges/ui-vue-3.svg" alt="前端协作：Vue 3" />
  <img src="./assets/tech-badges/ui-mediapipe.svg" alt="前端协作：MediaPipe" />
</p>

<details>
<summary>展开可复制的技术清单</summary>

- **后端服务：** Java、Spring Boot、Python、Flask、RESTful API
- **AI 应用与检索：** RAG、Embedding、Milvus、BM25、语义检索、SSE
- **数据与工程：** MySQL、Redis、RabbitMQ、Docker、Git
- **前端协作：** Vue 3、浏览器摄像头与 MediaPipe

</details>

我的习惯是先把一条完整链路跑通，再处理它在真实使用中会遇到的边界：请求失败怎么办，异步任务如何补偿，信息怎样隔离，结果如何解释。做项目时，我也会把运行方式和关键设计写进仓库，方便别人继续读下去。

更多小工具与实验在 [仓库列表 ↗](https://github.com/blrdy126889-sketch?tab=repositories)。

<a name="more"></a>
## 更多作品与文字

我会把学到的技术和做项目时遇到的问题写下来。你可以从 [技术笔记 ↗](https://blog.csdn.net/2403_82491400?type=blog)了解我的思考过程，也可以直接打开上面的项目仓库看实现。

这个主页还会继续更新。新项目、遇到的问题，以及值得认真记录的细节，都会慢慢放进来。

---

<p align="center"><sub>BlrDy · 让想法落地，也让答案有据可查。</sub></p>

<p align="center">
  <a href="https://hits.sh/github.com/blrdy126889-sketch/"><img src="https://hits.sh/github.com/blrdy126889-sketch.svg?label=PAGE%20VIEWS&color=8b6f79&style=flat-square" alt="主页浏览次数与趋势" /></a>
</p>
