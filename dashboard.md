我建议给 ScrollShot 独立开发一个 **Growth Dashboard（增长分析后台）**，将 Umami、Apple Campaign 和后续的 Google Search Console 数据整合起来。

最终目的是让你能够直接回答三个问题：

- 哪些 SEO 文章真正带来了 App 下载？
- 哪些页面和语言版本的商业价值最高？
- 哪些页面流量很大，但转化率低，值得优先优化？

考虑到你目前的技术架构，完全可以基于 Cloudflare 实现，初期无需额外购买服务器。

另外，我刚检查了线上首页，发现返回的 App Store 链接仍未包含 `web_home_en` 参数。本地代码已经有第一阶段的改造，正式采集数据前需要先确认生产部署。

## 一、Dashboard 页面设计

建议独立部署到 `dashboard.scrollshot.work`，仅允许你本人登录访问。

### 1. Overview — 整体转化概览

顶部支持选择最近 7 天、30 天、90 天和自定义日期，并展示环比变化。

| 网站访客 | 下载点击 | 首次下载 | 销售额 |
|---:|---:|---:|---:|
| **12,580** | **1,826** | **648** | **$326.80** |
| ↑ 23.6% | ↑ 18.2% | ↑ 32.5% | ↑ 28.4% |

以下均为模拟数据。

**核心转化漏斗**

```text
网站访问          12,580  ████████████████████  100%
                              ↓
下载按钮曝光       9,862  ████████████████       78.4%
                              ↓
下载按钮点击       1,826  ███                    14.5%
                              ↓
App Store 浏览    1,530  ██                     12.2%
                              ↓
首次下载             648  █                       5.2%
```

下方提供趋势折线图，支持同时查看网站流量、下载点击、实际下载和收入变化。

### 2. Pages — 页面转化排行榜

**这是我最建议优先开发的模块。**

| 页面 | UV | 点击 | 首次下载 | 最终转化率 | 收入 |
|---|---:|---:|---:|---:|---:|
| 英文首页 | 3,520 | 528 | 186 | 5.28% | $99 |
| iPhone Duo 教程 | 1,820 | 360 | 146 | 8.02% | $72 |
| 中文首页 | 1,650 | 285 | 125 | 7.58% | $58 |
| 在线长图拼接 | 2,860 | 230 | 68 | 2.38% | $29 |
| Mac 长截图教程 | 1,320 | 65 | 18 | 1.36% | $12 |

支持：

- 按下载量、转化率、收入排序。
- 按语言、页面类型、日期筛选。
- 点击某篇文章查看历史趋势。
- 对比本周和上周表现。
- 导出 CSV。

例如，在线拼接页面流量很大，但 App 下载转化率只有 2.38%，就值得进一步优化其下载引导。

### 3. CTA — 下载按钮转化分析

利用现有的 Umami 埋点，分析每个下载按钮的表现。

| 按钮位置 | 曝光用户 | 点击用户 | 点击率 |
|---|---:|---:|---:|
| Hero 首屏 | 3,260 | 352 | 10.80% |
| Nav 导航栏 | 3,520 | 106 | 3.01% |
| Pricing 价格区域 | 860 | 68 | 7.91% |
| Final CTA | 530 | 36 | 6.79% |
| Footer 页脚 | 420 | 8 | 1.90% |

这里可以帮助你决定：

- 哪些下载按钮值得强化。
- 哪些位置应该增加下载入口。
- 新增的 Try Online Free 是否影响 iOS 下载点击率。

现阶段 Apple 使用页面级 Campaign，因此可以分析按钮点击率，但无法准确区分每个按钮最终带来的实际下载量。

### 4. Languages — 多语言市场分析

ScrollShot 已经有多个语言版本，这个模块可以辅助判断下一步 SEO 投入方向。

| 语言 | UV | 首次下载 | 转化率 | 收入 | 每千访客收入 |
|---|---:|---:|---:|---:|---:|
| English | 5,200 | 286 | 5.50% | $168 | $32.31 |
| 中文 | 2,800 | 196 | 7.00% | $68 | $24.29 |
| 日本語 | 860 | 68 | 7.91% | $58 | $67.44 |
| Deutsch | 620 | 32 | 5.16% | $28 | $45.16 |

假设日文页面的每千访客收入最高，即使当前流量较小，也值得优先增加日文 SEO 文章。

语言版本和用户实际所在国家需要分别统计。

## 二、技术架构

建议沿用你现在的 Astro + Cloudflare 技术体系。

```text
┌──────────────────┐    ┌──────────────────────┐
│      Umami       │    │  App Store Connect   │
│                  │    │                      │
│  页面访问          │    │  产品页浏览            │
│  按钮曝光          │    │  首次下载              │
│  按钮点击          │    │  购买及收入            │
└────────┬─────────┘    └──────────┬───────────┘
         │ API                     │ API
         └────────────┬────────────┘
                      ↓
           Cloudflare Workers
              定时同步数据
                      ↓
              Cloudflare D1
              存储聚合数据
                      ↓
             Dashboard API
                      ↓
         dashboard.scrollshot.work
                      ↓
             Cloudflare Access
                 私有访问
```

| 模块 | 推荐技术 |
|---|---|
| 前端 | Astro + TypeScript |
| 数据可视化 | Apache ECharts |
| 后端 API | Cloudflare Workers |
| 定时任务 | Cloudflare Cron Triggers |
| 数据库 | Cloudflare D1 |
| 身份认证 | Cloudflare Access |
| 原始报表归档 | Cloudflare R2，可选 |

建议放在当前 Git 仓库的独立目录中，与官网分开构建和部署，避免影响官网 SEO 和加载速度。

## 三、如何获取真实数据

### 1. Umami API

你现在已经使用自托管 Umami。

现有服务地址为：

```text
https://umami.yongyuan.name
```

需要通过 API 获取：

| 指标 | 来源 |
|---|---|
| 页面 UV、PV | 页面访问统计 |
| 页面来源 | Referrer |
| 下载曝光 | download_ios_impression |
| 下载点击 | download_ios_click |
| Campaign | 事件自定义属性 |
| 按钮位置 | placement |
| 页面语言 | locale |

Umami 支持自定义事件属性。具体 API 接口需要结合你当前自托管实例的版本确认，尤其是事件用户去重能力。

[Umami Event Data 官方文档](https://docs.umami.is/docs/event-data)

### 2. App Store Connect API

这是整个 Dashboard 的关键。

不需要修改 ScrollShot iOS 客户端，可以通过 Apple 提供的 Analytics Reports API 获取相关数据。

建议优先接入以下三张报表。

| Apple 报表 | 用途 |
|---|---|
| App Store Discovery and Engagement | App Store 产品页浏览 |
| App Store Downloads | 首次下载、重复下载 |
| App Store Purchases | 购买、销售额、开发者收益 |

Apple 的下载和购买报表提供 Campaign 字段，能够用于归因分析。需要使用包含对应字段的详细报表，并处理隐私阈值。

官方文档：

- [App Store Downloads](https://developer.apple.com/documentation/analytics-reports/app-download)
- [App Store Purchases](https://developer.apple.com/documentation/analytics-reports/app-store-purchase)
- [Downloading Analytics Reports](https://developer.apple.com/documentation/appstoreconnectapi/downloading-analytics-reports)

## 四、两个平台的数据如何关联

第一阶段添加的 `campaign` 属性就是关键。

例如英文首页：

**Umami 数据**

```json
{
  "date": "2026-12-15",
  "campaign": "web_home_en",
  "visitors": 1000,
  "click_users": 150
}
```

**Apple 数据**

```json
{
  "date": "2026-12-15",
  "campaign": "web_home_en",
  "first_downloads": 60,
  "sales_usd": 29.99
}
```

后台通过日期和 Campaign Token 关联聚合数据。

| 指标 | 计算结果 |
|---|---:|
| 页面点击率 | 15% |
| 点击下载转化率 | 40% |
| 页面最终转化率 | 6% |
| 每千访客收入 | $29.99 |

这里属于聚合归因，无法识别某一个 Umami 访客最终是否下载或付费。跨平台转化率应标记为估算值。

## 五、数据库设计

建议第一版建立五张核心表。

| 数据表 | 用途 |
|---|---|
| `campaigns` | Campaign 与页面、语言、文章的映射 |
| `umami_daily` | 每日页面访问和下载点击数据 |
| `cta_daily` | 每日各按钮曝光和点击数据 |
| `apple_daily` | 每日下载、购买和收入数据 |
| `sync_logs` | 同步状态、失败原因和更新时间 |

其中 `campaigns` 可以直接根据第一阶段生成的 75 个页面归因标识初始化。

### 数据同步策略

| 数据来源 | 同步频率 | 更新策略 |
|---|---|---|
| Umami | 每小时 | 回查最近 2 天 |
| Apple Downloads | 每天 | 回查最近 7 天 |
| Apple Purchases | 每天 | 回查最近 7 天 |
| Apple 周报 | 每周 | 校验低流量 Campaign |
| Apple 月报 | 每月 | 校验月度数据 |

Apple 日报可能需要两天才能完整，因此 Dashboard 应明确显示数据更新日期。

另外，Apple 的隐私保护可能导致低流量 Campaign 暂时没有数据。此时应显示 `—`，不能直接当成零下载。

周报、月报也需要独立存储，避免与日报重复累计。

## 六、建议增加一个特别有价值的功能

### SEO Opportunity — 自动发现增长机会

让 Dashboard 根据实际数据自动筛选值得优化的页面。

例如：

| 页面 | 发现的问题 | 建议动作 |
|---|---|---|
| 在线长图拼接 | 高流量、低点击率 | 优化 App 下载引导 |
| iPhone Duo 教程 | 高点击、高下载率 | 扩展相关长尾关键词 |
| 日文首页 | 高收入、低流量 | 增加日文 SEO 内容 |
| Mac 教程 | iOS 下载转化低 | 优先分析 Mac 下载入口 |
| 某篇博客 | 高访问、低按钮曝光 | 将 CTA 前移 |

后续再接入 Google Search Console，就可以形成更完整的分析链路。

```text
Google 搜索曝光
       ↓
Google 搜索点击
       ↓
网站访问
       ↓
下载按钮点击
       ↓
App Store 首次下载
       ↓
购买及收入
```

Google 搜索关键词层面的数据只能做聚合分析，不能直接认定某个关键词带来了具体订单。

## 七、实施前需要准备什么

### Apple 部分

进入 [App Store Connect](https://appstoreconnect.apple.com/)。

**Users and Access → Integrations → App Store Connect API**

需要准备：

- Issuer ID
- Key ID
- `.p8` 私钥文件
- App ID，已经知道是 `6760192003`

建议由 Admin 初始化持续报表请求，日常同步使用权限较小的 Sales and Reports 密钥。

### Umami 部分

- Umami 服务地址，项目中已有。
- Website ID，项目中已有。
- 可读取该网站统计数据的专用账号或 API 凭据。

### Cloudflare 部分

- 创建 D1 数据库。
- 创建 Worker。
- 配置定时任务。
- 配置 Dashboard 子域名及访问权限。

密钥统一存储在服务端 Secrets 中，不提交到 Git，也无需把 `.p8` 私钥内容直接发到聊天中。

## 八、我的实施建议

建议分三步开发，先让数据产生实际价值。

| 阶段 | 开发内容 | 优先级 |
|---|---|---|
| V1.0 | Overview、页面排行榜、按钮分析、多语言分析、双平台自动同步 | P0 |
| V1.1 | 收入分析、日期对比、CSV 导出、增长机会识别 | P1 |
| V2.0 | Google Search Console、关键词分析、SEO 增长建议 | P2 |

**我最推荐先做 V1.0。**

可以先用模拟数据把 Dashboard 前端、数据库结构、数据同步程序和接口全部开发完成，让你直接预览交互及视觉效果，再配置真实 API 凭据。

这样即使 Apple Campaign 目前还没有积累足够的下载数据，也可以先把整套系统搭建起来。
