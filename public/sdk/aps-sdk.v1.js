/*!
 * 产物 SDK v1 —— 标准版平台能力的唯一入口。
 * 契约见 docs/标准版/契约_产物SDK_v1.md。
 *
 * 三条约束（改动前先读契约第四章）：
 *   1. aps.db / aps.shared 的 get/set/list 是**同步**的（localStorage 是同步 API，
 *      异步化会让模型生成的代码拿到 undefined）；
 *   2. **能力开关只决定走本地还是走云端**，命名空间始终都在（2026-10-10 起；
 *      原约束「未开通的命名空间不存在」废止）。关着时数据、账号、文件存在这台
 *      设备上；AI、通知这类本地做不了的返回 capability_disabled。见 isLocal；
 *   3. 产物里不出现**平台的**域名与密钥 —— 本文件默认走相对路径。
 *      唯一的例外是打成 App 的时候：包里没有后端，必须由打包方注入
 *      data-api-base 指向这个应用自己已经发布的那个地址（见 API_BASE）。
 *      ⚠️ 这条例外有两面：**发出去**的请求要拼 API_BASE（apiURL），
 *      后端**回给产物的文件地址**同样要拼（resolveFileURL）。只做前一半的
 *      后果是上传成功、而 <img> 是裂的 —— 那正是 2026-09-24
 *      修掉的那个缺陷。
 *      安装包另带 data-platform-base / data-app-key / data-app-slug（2026-10-22，H22）：
 *      地址缺失或连不上时去平台查当前地址，见 locateBackend。
 *
 * 两套实现共用一套接口，按能力逐项选：
 *   云端    → 请求同源的 /api/*（线上态、且这一项在 data-caps 里）
 *   本地    → localStorage 实现（预览态全部走它；线上态没开云端的那几项也走它）
 * data-mode="preview" 标明预览态；data-caps 列出走云端的能力，由平台注入 ——
 * 制作时就注入，发布时只改这两个属性，产物代码一个字节都不动。
 * 本地实现必须是「同一套语义的实现」，不是「假装成功」：账号也按 user 分区存，
 * 这样用户在预览里注册两个账号就能验证"数据是不是真的分开"。
 */
/* APS-CAPABILITIES-BEGIN
{
  "sdkVersion": "1.0.0",
  "capabilities": {
    "auth": {
      "name": "账号",
      "supports": [
        "用户名 + 密码注册与登录",
        "两种角色：管理员、普通用户；第一个注册的人自动是管理员",
        "管理员可以改别人的角色、可以重置别人的密码（生成一个临时密码当面转告）"
      ],
      "notSupports": [
        "微信登录、QQ 登录、Apple 登录等任何第三方账号",
        "手机号 + 短信验证码",
        "邮箱注册与邮件找回密码",
        "扫码登录",
        "用户自助找回密码（忘了只能找管理员重置）"
      ]
    },
    "data": {
      "name": "云端数据",
      "supports": [
        "每个人自己的数据（别人看不到）",
        "所有人共用的同一份数据",
        "访客不注册也能提交的表单，提交内容只有管理员看得到",
        "管理员导出提交内容为表格",
        "把任何一份数据导出成 Excel 能打开的表格（数据全部导出，不是只导前几百条）",
        "把一份表格导进来（先预览这一次会新增几条、覆盖几条、哪几行有问题，确认了才真的写）"
      ],
      "notSupports": [
        "多人同时编辑同一条内容并实时看到对方（协同编辑）",
        "复杂查询与统计（按条件筛选、聚合、连表）",
        "单条数据超过 256KB",
        "导入 Excel 原文件（.xls / .xlsx）—— 只认 CSV，Excel 里「另存为 CSV」即可",
        "一次导入超过 2000 行（再多要拆成几份分次导）",
        "撤销一次导入（覆盖掉的旧数据回不来，所以导之前一定要看那个预览）",
        "导进一个全新的、还没有任何数据的表时百分百认对格式：那种情况下看起来像数字的会当成数字（往已有的表里导则按已有数据的格式走，不会变）",
        "空着的格子：导进去就是没填，与「填了一个空」分不出来"
      ]
    },
    "storage": {
      "name": "文件与图片",
      "supports": [
        "上传图片与附件，拿到一个可以直接显示的地址",
        "图片在产品里直接显示，其它类型点击下载"
      ],
      "notSupports": [
        "真正删掉已经上传的文件（产品里可以把它从列表移走，文件本身留在服务器上）",
        "给文件加访问权限（拿到链接的人都能打开，与云存储上的图片一样）",
        "在线预览 Office 文档",
        "把多个文件打包成一个压缩包下载（只能一个一个下）",
        "视频转码",
        "单个文件超过 10MB",
        "上传 .html / .svg / .js（它们能在应用里执行脚本）"
      ]
    },
    "ai": {
      "name": "AI 对话",
      "supports": [
        "在产品里直接调用对话式 AI（一问一答，可以带上下文；问答、写文案、总结这一类）",
        "开箱即用：产品发布之后 AI 直接能用，店主不用在管理台里填任何 AI 设置",
        "平台会自动把这个产品的信息（产品名、定位、目标用户、使用场景、功能模块）带给 AI，产品里不用自己写一大段角色设定",
        "店名、营业时间、价目这类存在数据里的东西，产品可以在提问时另外带一句给 AI",
        "按平台积分计费，费用从做这个产品的人的积分里扣，来用产品的访客不用付"
      ],
      "notSupports": [
        "生成图片、改图",
        "读取图片或文件并提取字段（名片、单据、截图识别这一类）",
        "语音识别与合成",
        "自带知识库检索",
        "一个字一个字往外蹦的打字机效果（要等整段回答完才显示）",
        "单次回答超过 60 秒（超时会提示重试）",
        "做产品的人积分用完之后继续回答（会提示 AI 暂时用不了）"
      ]
    },
    "notify": {
      "name": "消息通知与定时提醒",
      "supports": [
        "给管理员发邮件通知（有人报名了、有人留言了这一类）",
        "定时提醒：到点发一封邮件，可以只提醒一次，也可以每天或每周重复",
        "列出已经排下的提醒、取消其中一条",
        "由产品管理员在产品自带的管理台里填写邮箱与收信地址，产品里看不到这些"
      ],
      "notSupports": [
        "网页推送（浏览器右下角弹出来的那种通知）",
        "短信",
        "微信服务号 / 公众号推送",
        "App 推送",
        "给注册用户本人发邮件（用户表里没有邮箱，只能发给管理员在管理台里设好的地址）",
        "普通使用者指定收件人（只有管理员能填收件人，否则产品会变成一台群发机）",
        "比「每天」「每周」更复杂的重复规则（每月最后一个周五这类做不到）",
        "秒级准时：服务端每 15 秒检查一次，到点后最多晚十几秒发出，不能当闹钟或打卡计时用",
        "确认对方有没有收到、有没有打开（邮件也可能被判成垃圾邮件）"
      ]
    },
    "maps": {
      "name": "地图与位置",
      "supports": [
        "点一下跳到地图去导航：手机上唤起高德/百度地图 App，电脑上打开它们的网页版",
        "只有地点名字也行（按名字搜），有经纬度就直接定位到那个点",
        "可以只要那个链接不跳转（产品想自己画一个「导航」按钮或者做成二维码时用）",
        "开车 / 步行 / 公交 / 骑行四种出行方式"
      ],
      "notSupports": [
        "内嵌地图：产品页面里看不到地图，只有一个跳出去的按钮",
        "在地图上选点、拖动标记来确定位置（要经纬度的话，让使用者去地图 App 里复制，或者直接用地点名字）",
        "路径规划（算出几条路线、几公里、要多久，都在跳过去之后的那个 App 里看）",
        "实时轨迹、导航过程的语音播报、到达提醒",
        "附近搜索（找附近 500 米内的店）",
        "获取使用者当前位置（那是浏览器的定位权限，产品自己调 navigator.geolocation，与这项能力无关）",
        "保证一定能唤起 App（没装高德/百度就退回网页版；浏览器拦了新窗口会有提示，不会点了没反应）"
      ]
    }
  }
}
APS-CAPABILITIES-END */

(function (global) {
  'use strict';

  // ── 运行模式 ──────────────────────────────────────────────

  var script = document.currentScript || (function () {
    var all = document.getElementsByTagName('script');
    return all[all.length - 1];
  })();

  // 预览态由工作台注入时显式标注。不靠"请求 /api 失败就当预览"来判断 ——
  // 那会让每次预览都先等一个必然失败的请求。
  var MODE = (script && script.getAttribute('data-mode')) === 'preview' ? 'preview' : 'live';
  // 哪些能力走云端，由注入方用 data-caps 直接给（预览态与平台发布出去的页面都会带）。
  // 没带这个属性的是老产物，线上态退回到启动时拉 /api/meta。
  var PRESET_CAPS = (script && script.getAttribute('data-caps')) || '';
  var HAS_PRESET_CAPS = !!(script && script.hasAttribute && script.hasAttribute('data-caps'));

  /*
   * API 根地址。空 = 走相对路径（网页版：产物和后端在同一个 origin 下）。
   *
   * 装成 App 之后就不行了：安卓包里产物是 file:///android_asset/app.html，
   * Windows 包是 WebView2 映射出来的 https://app.<appID>.local —— 两种情况下
   * 相对路径都指向包内，而包里没有后端。2026-09-23 实测：Windows 包打开是
   * 产物自己的「服务未加载」兜底页。
   *
   * 所以打包时由平台注入这个属性，指向这个应用**已经发布的那个线上地址**。
   * 这是约束 3（产物里不出现任何域名）唯一的例外，而且例外得有道理：
   * 那是用户自己应用的地址，不是平台的地址 —— 产物整包搬走之后它照样成立。
   */
  var API_BASE = (function () {
    var v = (script && script.getAttribute('data-api-base')) || '';
    return v.replace(/\/+$/, '');
  })();

  /*
   * 安装包自己找云端（2026-10-22，H22）。
   *
   * API_BASE 是出包那一刻写死的。之后重新发布换了端口，已装的包就连不上；旧端口被别的应用占了，
   * 包会连到别人的后端、数据写错地方。iOS 是当场生成的，出包时可能还没有后台。所以包里再带三样：
   *
   *   data-platform-base  平台地址，查地址的接口挂在它下面
   *   data-app-key        带签名的应用标识（防按项目号枚举）
   *   data-app-slug       预期的应用 slug；连上后核对 /api/meta 报的 slug，对不上就当地址失效
   *
   * 启动时依次试：一小时内缓存的地址 → 包里写的地址 → 去平台查当前地址；找到就把 API_BASE 换成它。
   * 每一步 3 秒内没回音就放弃，平台也够不着时照常以本机方式打开，不让用户干等。
   * 网页出口（同源）不带这些属性，行为完全不变。
   */
  var PLATFORM_BASE = ((script && script.getAttribute('data-platform-base')) || '').replace(/\/+$/, '');
  var APP_KEY = (script && script.getAttribute('data-app-key')) || '';
  var APP_SLUG = (script && script.getAttribute('data-app-slug')) || '';
  var LOCATE_TTL_MS = 60 * 60 * 1000;
  var LOCATE_TIMEOUT_MS = 3000;

  function locateCacheKey() { return 'aps:locate:' + APP_KEY; }

  function readLocateCache() {
    try {
      var v = JSON.parse(window.localStorage.getItem(locateCacheKey()) || 'null');
      if (v && v.base && Date.now() - (v.at || 0) < LOCATE_TTL_MS) return v;
    } catch (e) { /* 读不到缓存就当没有 */ }
    return null;
  }

  function writeLocateCache(base, slug) {
    try {
      window.localStorage.setItem(locateCacheKey(), JSON.stringify({ base: base, slug: slug || '', at: Date.now() }));
    } catch (e) { /* 存不下就下次再查 */ }
  }

  /** 取一个 JSON，ms 毫秒内没回来就算失败。 */
  function fetchJSONWithin(url, ms) {
    return new Promise(function (resolve, reject) {
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (ctrl) ctrl.abort();
        reject(new Error('timeout'));
      }, ms);
      fetch(url, ctrl ? { signal: ctrl.signal } : undefined).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      }).then(function (data) {
        clearTimeout(timer);
        resolve(data);
      }, function (err) {
        clearTimeout(timer);
        reject(err);
      });
    });
  }

  /** 问一个地址上的后端开了哪些能力；连不上、或报的 slug 与预期不符（端口被别的应用复用）时得到 null。 */
  function probeMeta(base, expectSlug) {
    if (!base) return Promise.resolve(null);
    return fetchJSONWithin(base + '/api/meta', LOCATE_TIMEOUT_MS).then(function (meta) {
      if (!meta || (expectSlug && meta.slug && meta.slug !== expectSlug)) return null;
      return meta;
    }, function () { return null; });
  }

  /** 去平台查这个应用当前的后台地址：{ api_base, slug }，还没有后台或查不到时得到 null。 */
  function askPlatform() {
    return fetchJSONWithin(PLATFORM_BASE + '/api/studio/app-locate/' + encodeURIComponent(APP_KEY), LOCATE_TIMEOUT_MS)
      .then(function (r) { return r && r.api_base ? r : null; }, function () { return null; });
  }

  /** 找到这个应用的后端并拿到它的开关（/api/meta）；找到就把 API_BASE 换成它，都不行得到 null。 */
  function locateBackend() {
    var cached = readLocateCache();
    var tries = [];
    if (cached) tries.push({ base: cached.base, slug: cached.slug || APP_SLUG, fromCache: true });
    if (API_BASE && !(cached && cached.base === API_BASE)) tries.push({ base: API_BASE, slug: APP_SLUG });
    function next(i) {
      if (i >= tries.length) {
        return askPlatform().then(function (loc) {
          if (!loc) return null;
          var base = String(loc.api_base).replace(/\/+$/, '');
          return probeMeta(base, loc.slug).then(function (meta) {
            if (!meta) return null;
            writeLocateCache(base, loc.slug);
            API_BASE = base;
            return meta;
          });
        });
      }
      var t = tries[i];
      return probeMeta(t.base, t.slug).then(function (meta) {
        if (!meta) return next(i + 1);
        if (!t.fromCache) writeLocateCache(t.base, meta.slug || t.slug);
        API_BASE = t.base;
        return meta;
      });
    }
    return next(0);
  }

  /** 把 /api/... 拼成完整地址。API_BASE 为空时原样返回（相对路径）。 */
  function apiURL(path) {
    if (!API_BASE) return path;
    return API_BASE + path;
  }

  /**
   * 把后端回给我们的**文件地址**变成产物能直接用的地址。
   *
   * ## 这个函数是补一个已经上线的缺陷（2026-09-24）
   *
   * 在此之前，apiURL 只管**发出去**的请求路径，而后端在响应体里回的 url
   * （aps.storage.upload 的 { url }）是原样透给产物的
   * 相对路径 `/api/files/xxx`。
   *
   * 在网页出口上这是对的：产物和后端同源，浏览器按页面地址解析。
   * **在三条 App 出口上它必裂** —— 那里产物是
   *
   *	安卓     file:///android_asset/app.html
   *	Windows  https://app.<appID>.local
   *	iOS      同理
   *
   * 而后端在别处（由 data-api-base 指过去）。`<img src="/api/files/xxx">`
   * 解析到包内，包里没有后端，结果是一个**裂图**，而且不报任何错 ——
   * 接口回的是 200，控制台只有一条 404。
   *
   * 这个缺陷从「文件与图片存储」上线那天（commit 7e7b6718）就在，
   * 只是那之前没人在 App 出口上传过图。SDK 文件头原来那句
   * 「返回的 url 是相对路径，产物整包搬走之后它照样成立」在网页出口成立、
   * 在 App 出口是错的，已经改掉。
   *
   * ## 为什么收在 SDK 而不是后端
   *
   * 后端**不知道产物被装到哪儿去了** —— 同一个后端同时服务网页、APK、
   * Windows 包三种出口，它回相对路径是它该说的话。知道"我在哪儿、后端在
   * 哪儿"的只有 SDK（那正是 data-api-base 的含义）。收在这里还有一个好处：
   * 将来任何一项回文件地址的能力，接上这个函数就自动成立。
   *
   * 四种输入都要能过：
   *
   *	data: / blob:        预览态的占位图与本地文件 → 原样（拼了就废）
   *	http:// https://     已经是绝对地址          → 原样（别拼两遍）
   *	API_BASE 为空        网页出口，同源          → 原样（相对路径正是对的）
   *	/api/files/xxx       App 出口                → 拼上 API_BASE
   */
  function resolveFileURL(u) {
    if (!u || typeof u !== 'string') return u;
    if (/^(data:|blob:)/i.test(u)) return u;
    if (/^https?:\/\//i.test(u)) return u;
    if (!API_BASE) return u;
    return u.charAt(0) === '/' ? API_BASE + u : API_BASE + '/' + u;
  }

  /*
   * 把一个带 url 字段的响应交给产物之前，补齐两样：
   *
   *   path  后端给的**规范形态**（相对路径）。产物要存的是它。
   *   url   按本出口的 API_BASE 解析过、可以直接进 <img src> 的地址。
   *
   * 为什么要分成两个：产物只有一份数据，而同一个应用有网页、APK、Windows、
   * iOS 四种装法。只给 url 的话，产物存进去的就是**某一个出口**当时的地址 ——
   * 网页出口存的是相对路径，APK 读到它会解析到安装包内部（包里没有后端）；
   * 反过来 APK 存的绝对地址虽然各处都能用，却把那一刻的 IP 和端口固化进了数据。
   * 存 path、显示时解析，数据才是中立的。
   */
  function withResolvedURL(res) {
    if (res && typeof res === 'object' && res.url) {
      if (!res.path) res.path = res.url;
      res.url = resolveFileURL(res.url);
    }
    return res;
  }

  /*
   * 图片加载失败时按 API_BASE 重试一次。
   *
   * 这是给**已经发布出去的应用**兜的：它们的数据库里存的是相对路径，
   * 而我们改不了用户的数据。没有这张网的话，那些应用装成 APK 之后
   * 历史图片全是裂的，而且只能靠重新发布一版产物来修。
   *
   * 三条约束，每条都对应一种会把事情弄更糟的写法：
   *   · 只在 API_BASE 非空时装（网页出口同源，相对路径本来就是对的）；
   *   · 只管 /api/files/ 开头的 —— 产物里别的图（logo、CDN 素材）跟我们无关，
   *     碰它们就是把一次失败变成两次；
   *   · 每个元素只重试一次。真的坏掉的图会一直 error，不做标记就是死循环。
   */
  function installBrokenImageRetry() {
    if (!API_BASE || typeof document === 'undefined' || !document.addEventListener) return;
    // 捕获阶段：<img> 的 error 不冒泡，挂在冒泡阶段收不到。
    document.addEventListener('error', function (e) {
      var el = e && e.target;
      if (!el || el.tagName !== 'IMG' || el.__apsRetried) return;
      var src = el.getAttribute ? el.getAttribute('src') : el.src;
      if (!src || src.indexOf('/api/files/') !== 0) return;
      el.__apsRetried = true;
      el.src = resolveFileURL(src);
    }, true);
  }

  var TOKEN_KEY = 'aps.token';
  var state = { user: null, caps: {}, ready: false };
  var readyQueue = [];
  var changeHandlers = [];
  var errorHandlers = [];

  // ── 错误 ──────────────────────────────────────────────────

  function ApsError(code, message, status) {
    // 这几个码的文案**只用 SDK 自己这一句**，不用后端带回来的 message：
    // 产物几乎都是直接把 e.message 显示出来的，而这几条是访客会看到的，
    // 后端（或平台）那句话里可能写着积分、余额这类只该做产品的人知道的事。
    if (FIXED_TEXT_CODES[code] && ERROR_TEXT[code]) message = ERROR_TEXT[code];
    var e = new Error(message || code);
    e.name = 'ApsError';
    e.code = code;
    e.status = status;
    return e;
  }

  /** 契约 §3.7：每种错误都要有一句用户看得懂的话。 */
  var ERROR_TEXT = {
    unauthorized: '请先登录',
    forbidden: '你没有权限做这个操作',
    capability_disabled: '这项功能还没有开通',
    not_found: '找不到这条内容',
    payload_too_large: '内容太大了，换小一点的试试',
    quota_exceeded: '操作太频繁了，歇一会儿再试',
    server_error: '服务暂时不可用，稍后再试',
    data_incomplete: '数据较多，有一部分没有加载出来，刷新页面再试',
    network_error: '网络好像断了，检查一下连接',
    // AI 对话由平台提供、开箱即用（费用从做产品的人的平台积分里扣），
    // 所以正常情况下访客能碰到的失败只有下面头三条。该动手的人不一样，
    // 码就得分开：头一条找店主，后两条访客自己再试一次就行。
    // 后端那边的对位说明见 aps-backend/internal/api/api.go 的错误码表。
    //
    // ai_credits_exhausted 是**访客会看到的**那一句：不提积分、充值、余额
    //（那是做产品的人和平台之间的事，访客既不懂也帮不上忙），只说去找店主。
    ai_credits_exhausted: 'AI 暂时用不了，请联系店主',
    ai_timeout: 'AI 想得太久了，稍后再试，或者把问题问得短一点',
    ai_upstream_error: 'AI 服务暂时不可用，稍后再试',
    // 下面两条正常不会出现：一条是这个产品没开 AI，一条是平台认不出这个应用。
    // 都是部署本身的问题，访客能做的也只有找店主。
    ai_capability_off: '这个产品没有开通 AI，请联系店主',
    ai_app_key_invalid: 'AI 暂时用不了，请联系店主',
    // 自部署才会遇到：既没接平台、也没填自己的 AI 密钥。
    ai_not_configured: 'AI 还没有配置好，请联系店主',
    // 以下三条只在店主自部署、填了自己服务商的密钥时才会出现。
    // 后端会把缺的是哪一项写进 message，所以这几句兜底文案只说方向。
    ai_incomplete_config: 'AI 的配置还差一项或模型名不对，请让管理员检查服务地址和 AI 模型名',
    ai_auth_failed: 'AI 服务不认这个密钥，请让管理员检查填写的 AI 密钥',
    ai_quota_exceeded: 'AI 的额度用完了，请让管理员去模型服务商那边处理',
    // 消息通知与定时提醒（D6）。同一条判据：该动手的人不一样，就得是两个码。
    //   前四条找管理员（他要去管理台改配置），后三条是当下这次调用的问题。
    notify_not_configured: '还没有配置邮件服务，请让管理员在管理台的设置里填写邮箱',
    notify_incomplete_config: '邮件的配置还差一项，请让管理员到管理台的设置里检查',
    notify_auth_failed: '邮件服务器不认这个邮箱账号或密码，请让管理员到管理台检查（QQ / 163 这类要填授权码）',
    notify_unreachable: '连不上邮件服务器，请让管理员检查管理台里填的服务器地址和端口',
    notify_bad_recipient: '收件人的邮箱地址不对，检查一下再发',
    // 这一条的文案是写给**做产品的人**看的，不是给访客看的 —— 它只会在
    // 产物自己写错（在 send 里塞了 to）时出现，而那是代码要改，不是用户能解决的。
    notify_recipient_forbidden: '只有管理员能指定收件人，发通知时不要填 to',
    notify_timeout: '邮件服务器响应太慢，这封信没发出去，稍后再试',
    notify_send_failed: '这封邮件没能发出去，稍后再试'
  };

  /** 见 ApsError：这些码一律用上面那句文案，不透传后端的 message。 */
  var FIXED_TEXT_CODES = {
    ai_credits_exhausted: true,
    ai_app_key_invalid: true
  };

  function reportError(err) {
    for (var i = 0; i < errorHandlers.length; i++) {
      try { errorHandlers[i](err); } catch (e) { /* 处理器自己出错不能连累主流程 */ }
    }
    // SDK 自带兜底提示：模型生成的产物几乎不写错误处理，
    // 不兜的话失败的表现就是"点了没反应"。
    toast(ERROR_TEXT[err.code] || err.message || '出了点问题');
  }

  // ── HTTP ──────────────────────────────────────────────────

  function token() {
    try { return global.localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return memToken; }
  }
  // sandbox iframe 里 localStorage 会抛 SecurityError，退回内存。
  var memToken = '';
  function setToken(v) {
    memToken = v || '';
    try {
      if (v) global.localStorage.setItem(TOKEN_KEY, v);
      else global.localStorage.removeItem(TOKEN_KEY);
    } catch (e) { /* 内存里那份已经写了 */ }
  }

  function request(method, path, body) {
    var opts = { method: method, headers: {} };
    var t = token();
    if (t) opts.headers['Authorization'] = 'Bearer ' + t;
    if (appPassword) opts.headers['X-App-Password'] = appPassword;
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    return fetch(apiURL(path), opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (res.ok) return data;
        throw ApsError(data.code || 'server_error', data.message, res.status);
      });
    }, function () {
      throw ApsError('network_error', ERROR_TEXT.network_error);
    });
  }

  /** 与 request 同，但回原始 Response —— 写入要从 ETag 读回版本号。 */
  function requestRaw(method, path, rawBody, extraHeaders) {
    var opts = { method: method, headers: { 'Content-Type': 'application/json' } };
    var t = token();
    if (t) opts.headers['Authorization'] = 'Bearer ' + t;
    if (appPassword) opts.headers['X-App-Password'] = appPassword;
    if (extraHeaders) Object.keys(extraHeaders).forEach(function (k) { opts.headers[k] = extraHeaders[k]; });
    if (rawBody !== null && rawBody !== undefined) opts.body = rawBody;
    return fetch(apiURL(path), opts).then(function (res) {
      if (res.ok) return res;
      return res.json().catch(function () { return {}; }).then(function (data) {
        throw ApsError(data.code || 'server_error', data.message, res.status);
      });
    }, function () {
      throw ApsError('network_error', ERROR_TEXT.network_error);
    });
  }

  /**
   * 上传 multipart 表单。
   *
   * 不能复用 request()：那个会设 Content-Type: application/json，
   * 而 multipart 的 Content-Type 里带着 boundary，必须由浏览器自己生成 ——
   * 手动设一个就会让服务端解不出分界，表现是"上传永远失败"而且报错指不到原因。
   */
  function uploadForm(path, formData) {
    var opts = { method: 'POST', headers: {}, body: formData };
    var t = token();
    if (t) opts.headers['Authorization'] = 'Bearer ' + t;
    if (appPassword) opts.headers['X-App-Password'] = appPassword;
    return fetch(apiURL(path), opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (res.ok) return data;
        throw ApsError(data.code || 'server_error', data.message, res.status);
      });
    }, function () {
      throw ApsError('network_error', ERROR_TEXT.network_error);
    });
  }

  // 访问密码：应用设成密码保护时，所有请求都要带上它。
  // 存在内存里而不是 localStorage —— 它是"能不能打开这个应用"的凭据，
  // 留在磁盘上等于任何能碰这台设备的人都进得来。
  var appPassword = '';

  // ── 数据（同步语义）─────────────────────────────────────
  //
  // 契约约束 1：get / set / list 必须**同步**返回。localStorage 是同步 API，
  // 异步化会让模型生成的代码拿到 undefined。
  //
  // 实现方式：内存镜像 + 启动快照 + 写入异步回传。
  //   - 启动时拉一次快照填进 mirror，aps.ready 在此之后触发；
  //   - get/list 只读 mirror，永远同步；
  //   - set 先改 mirror（立即可见）再异步推送，失败走 onError **但不回滚** ——
  //     回滚会让用户看到自己刚填的内容突然消失，比一条提示糟得多。

  /** mirror[scope][collection][key] = { value, version } */
  var mirror = { private: {}, shared: {} };
  /** 待回传的写入队列，按 scope|collection|key 去重（同一条只留最后一次）。 */
  var pending = {};
  var flushing = false;

  function bucket(scope, collection) {
    if (!mirror[scope]) mirror[scope] = {};
    if (!mirror[scope][collection]) mirror[scope][collection] = {};
    return mirror[scope][collection];
  }

  function dataPath(scope, collection, key) {
    return '/api/data/' + scope + '/' + encodeURIComponent(collection) +
      (key !== undefined ? '/' + encodeURIComponent(key) : '');
  }

  /** 把一次写入排进队列。同一条重复写只保留最后一次 —— 中间态没有意义。 */
  function enqueue(scope, collection, key, value, remove) {
    pending[scope + '|' + collection + '|' + key] = {
      scope: scope, collection: collection, key: key, value: value, remove: remove
    };
    scheduleFlush();
  }

  function scheduleFlush() {
    if (flushing) return;
    flushing = true;
    // 攒一个微任务再发：产物里常见的写法是循环里连着 set 好几条，
    // 攒一下能把它们合成几次请求而不是几十次。
    setTimeout(flush, 0);
  }

  function flush() {
    var jobs = Object.keys(pending).map(function (k) { return pending[k]; });
    pending = {};
    flushing = false;
    if (!jobs.length) return;

    jobs.forEach(function (job) {
      var b = bucket(job.scope, job.collection);
      var entry = b[job.key];
      if (job.remove) {
        request('DELETE', dataPath(job.scope, job.collection, job.key)).catch(reportError);
        return;
      }
      // 带上版本号做乐观锁：仅当本地知道版本时才带 —— 不知道版本的
      // 第一次写入必须当新建处理，带 0 会被服务端当成"期望它存在"。
      var headers = entry && entry.version ? { 'If-Match': String(entry.version) } : null;
      requestRaw('PUT', dataPath(job.scope, job.collection, job.key), job.value, headers)
        .then(function (res) {
          var v = res.headers.get('ETag');
          if (v && b[job.key]) b[job.key].version = parseInt(v, 10);
        })
        .catch(function (err) {
          // 冲突：别人改过了。**不回滚本地**，但要让产物知道该刷新。
          if (err.code === 'version_conflict') {
            err.message = '这条数据刚被别人改过，刷新一下再试';
          }
          reportError(err);
        });
    });
  }

  /**
   * 预览态写入本地。线上态走 enqueue，两条路的语义必须一致。
   *
   * 分区键只有 private 用用户 id —— shared 和 inbox 是全域的，所有人读同一份。
   * 这里曾经一律按当前用户分区，写进去的是 `shared|1|…`，而读快照那边按
   * `shared|0|…` 取（那边是对的）。表现是"提交成功了但列表永远是空的"，
   * 而且刷新之后自己填的也不见了 —— 报名、投票这类产品的主线功能全废，
   * 却没有任何报错。2026-09-22 实跑撞到的就是这个。
   */
  function localScopeOwner(scope) {
    return scope === 'private' && state.user ? state.user.id : 0;
  }

  /*
   * 预览态模拟云端数据时，按线上后端同样的规则拦写入（2026-10-10 起）。
   *
   * 预览没有后端，原先本地实现什么都放行；线上后端却会拒掉未登录的写入、
   * 不合规的集合名与键名、超过 256KB 的单条数据 —— 于是「预览里存得好好的，
   * 发布后一刷新就没了」。这里照 aps-backend 的判权表做一遍（internal/api/data.go 的
   * authorize 与 nameRe、store.MaxValueBytes），被拒的不落盘，并像线上一样经 onError 报出来。
   * 内存镜像照线上的样子不回滚。
   *
   * 只在预览、而且云端数据开着时生效：能力关着时线上也是本地实现，本来就不拦。
   */
  var NAME_RE = /^[a-zA-Z0-9_-]{1,64}$/;
  var MAX_VALUE_BYTES = 256 * 1024;
  function previewCloudDenial(scope, collection, key, value, remove) {
    if (MODE !== 'preview' || !state.caps.data) return null;
    if (!NAME_RE.test(String(collection)) || !NAME_RE.test(String(key))) {
      return ApsError('bad_request', '集合名和键名只能用字母、数字、下划线、中划线，不超过 64 个字符', 400);
    }
    if (scope === 'private' && !state.user) return ApsError('unauthorized', ERROR_TEXT.unauthorized, 401);
    if (scope === 'shared' && !state.user) return ApsError('unauthorized', ERROR_TEXT.unauthorized, 401);
    if (!remove) {
      var size = 0;
      try { size = JSON.stringify(value === undefined ? null : value).length; } catch (e) { size = 0; }
      if (size > MAX_VALUE_BYTES) return ApsError('payload_too_large', ERROR_TEXT.payload_too_large, 413);
    }
    return null;
  }

  function localSave(scope, collection, key, value, remove) {
    var denied = previewCloudDenial(scope, collection, key, value, remove);
    if (denied) {
      // 线上是异步同步失败后才报，这里也放到下一拍，产物看到的时序一样。
      setTimeout(function () { reportError(denied); }, 0);
      return;
    }
    local.saveData(scope, localScopeOwner(scope), collection, key, value, remove).catch(reportError);
  }

  /** 生成一个域的读写接口。三个域共用这套实现，差别只在服务端判权。 */
  function makeStore(scope) {
    return {
      get: function (collection, key) {
        var e = bucket(scope, collection)[key];
        return e ? e.value : undefined;
      },
      set: function (collection, key, value) {
        bucket(scope, collection)[key] = {
          value: value,
          version: (bucket(scope, collection)[key] || {}).version || 0
        };
        if (isLocal('data')) localSave(scope, collection, key, value);
        else enqueue(scope, collection, key, JSON.stringify(value), false);
        return value;
      },
      remove: function (collection, key) {
        delete bucket(scope, collection)[key];
        if (isLocal('data')) localSave(scope, collection, key, undefined, true);
        else enqueue(scope, collection, key, null, true);
      },
      list: function (collection) {
        var b = bucket(scope, collection);
        return Object.keys(b).sort().map(function (k) {
          return { key: k, value: b[k].value };
        });
      },
      /** 超出快照上限时用它翻页。异步 —— 这是刻意的，它本来就是"更多"。 */
      listPage: function (collection, opts) {
        opts = opts || {};
        var q = '?limit=' + (opts.limit || 50) + (opts.cursor ? '&cursor=' + encodeURIComponent(opts.cursor) : '');
        if (isLocal('data')) {
          var items = this.list(collection);
          return Promise.resolve({ items: items, nextCursor: null });
        }
        return request('GET', dataPath(scope, collection) + q).then(function (res) {
          return {
            items: (res.items || []).map(function (it) {
              return { key: it.key, value: safeParse(it.value) };
            }),
            nextCursor: res.nextCursor || null
          };
        });
      },
      /**
       * 导出成 CSV 并触发下载。
       *
       * ## 线上态走服务端，**这一点很要紧**
       *
       * 这里曾经一律从内存镜像里拼（也就是下面那条预览的路）。而镜像来自
       * /api/snapshot，每个集合最多 500 条 —— 于是第 501 条起悄悄不在导出的
       * 文件里，**而用户不会知道**：下载成功、Excel 打得开、看上去是完整的一份。
       *
       * 「数据要能带走」是这个产品的定位要求，一份静默残缺的导出把它直接推翻了。
       * 所以线上态改走后端那条（GET .../export.csv，它翻页读全量）。
       *
       * 预览态仍然用内存那条，而且那是对的：预览里的数据本来就全在浏览器里，
       * 不存在截断，也没有后端可问。
       */
      exportCSV: function (collection) {
        if (!isLocal('data')) {
          return downloadServerCSV(dataPath(scope, collection) + '/export.csv', collection);
        }
        var rows = this.list(collection);
        downloadCSV(collection, rows);
        return Promise.resolve({ ok: true, rows: rows.length, preview: true });
      },

      /**
       * 把一个 CSV 文件导进这个集合。
       *
       *   aps.db.importCSV(file, collection, opts) → Promise<结果>
       *   aps.shared.importCSV(file, collection, opts)
       *
       *   file        <input type="file"> 拿到的 File
       *   opts.dryRun true = **只预演不写**，回的数字是"将会"
       *   opts.onConflict 'overwrite'（默认）/ 'skip'
       *
       * 结果（预演与真导入是同一个形状）：
       *
       *   { dryRun, total, created, overwritten, skipped, failed, duplicates,
       *     errors: [{ line, key, message }], columns, mode }
       *
       * ## 先 dryRun 再导，这一步不能省
       *
       * 撞键默认是**覆盖**，而覆盖回不来。产物该做的是：先 dryRun 拿到
       * "会新增 N 条、覆盖 M 条、这几行有问题"，摆给用户看，他点了确认
       * 再用同样的参数导一次。跳过这一步的后果是用户把一份列名对不上的
       * 表格导进去，把三百条真数据盖成了空的。
       *
       * ## 与 exportCSV 是对称的
       *
       * 导出的那份文件原样导回来，数据一样：key 列对应记录的键，其余列
       * 对应值里的字段，带 BOM、CRLF、引号里的逗号与换行都认。
       * 两处**刻意的不精确**要知道：
       *
       *   - 空单元格不会写进去（CSV 里分不出"空字符串"和"没有这个字段"，
       *     而并集表头会让每一行都带上别人的字段名 —— 一律写空的话，
       *     每条记录都会凭空长出十几个空字段）；
       *   - 看起来像数字的会还原成数字，但**只在能原样转回去的时候**：
       *     手机号 13800138000 会变成数字（它转回去还是它），而以 0 开头的
       *     编号、超长的身份证号留作字符串（转成数字就损坏了，且找不回来）。
       */
      importCSV: function (file, collection, opts) {
        // 参数写反了也认：exportCSV 是 (collection)，模型偶尔会按那个顺序写成
        // importCSV(collection, file)。一眼看得出意图，拒绝它只是为难人。
        if (typeof file === 'string' && collection && typeof collection !== 'string') {
          var swap = file; file = collection; collection = swap;
        }
        return runImportCSV(scope, file, collection, opts);
      }
    };
  }

  function safeParse(s) {
    try { return JSON.parse(s); } catch (e) { return s; }
  }

  // ── CSV ───────────────────────────────────────────────────
  //
  // 导出与导入共用这一段。两边的规则必须**严格对称** ——「导出的那份文件
  // 原样导回来，数据要一样」是这项能力的验收条件，而任何一处不对称
  //（表头顺序、引号怎么转义、BOM 要不要、空单元格算什么）都会让它悄悄不成立。
  //
  // 服务端那一侧（aps-backend/internal/api/data_csv.go）按同一套规则生成，
  // 改这里就要一起改那里。

  /**
   * CSV_BOM 没有它 Excel 打开中文是乱码，而用户导出来多半就是要用 Excel 看。
   * 写成转义序列而不是把那个字符直接贴进来 —— 它在编辑器里是**看不见**的，
   * 贴进源码之后谁也不知道那儿有个字符。
   */
  var CSV_BOM = '\uFEFF';

  /** 把记录数组拼成 CSV 文本（含 BOM，CRLF 换行）。 */
  function buildCSV(rows) {
    // 列名取所有记录键的并集：产物的数据结构由模型自定，
    // 只看第一条会漏掉后面记录里才出现的字段 —— 那是整整一列凭空消失。
    var cols = [];
    var seen = {};
    var hasScalar = false;
    rows.forEach(function (r) {
      if (r.value && typeof r.value === 'object' && !Array.isArray(r.value)) {
        Object.keys(r.value).forEach(function (k) {
          if (!seen[k]) { seen[k] = true; cols.push(k); }
        });
      } else if (r.value !== undefined && r.value !== null) {
        // 值不是对象（模型直接存了一个字符串、数字或数组）。给它一列 value，
        // 不然这条记录导出来只剩一个 key，内容整条丢掉 —— 而"导出的东西
        // 再导回来要一样"是这一族的基本要求。这一列曾经没有。
        hasScalar = true;
      }
    });
    var headers = ['key'].concat(cols);
    if (hasScalar && !seen.value) headers.push('value');

    var lines = [headers.map(csvCell).join(',')];
    rows.forEach(function (r) {
      var isObject = r.value && typeof r.value === 'object' && !Array.isArray(r.value);
      lines.push(headers.map(function (h) {
        if (h === 'key') return csvCell(r.key);
        if (isObject) return csvCell(r.value[h]);
        return h === 'value' ? csvCell(r.value) : '';
      }).join(','));
    });
    return CSV_BOM + lines.join('\r\n');
  }

  function csvCell(v) {
    if (v === undefined || v === null) return '';
    var s = typeof v === 'object' ? JSON.stringify(v) : String(v);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  /** 把一段文本存成文件触发下载。 */
  function saveTextFile(name, text) {
    saveBlobFile(name, new Blob([text], { type: 'text/csv;charset=utf-8' }));
  }

  /** 把一段现成的字节存成文件。服务端发什么就存什么，不解码也不重编码。 */
  function saveBlobFile(name, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /** 把内存里的记录导成 CSV 并触发下载（预览态、以及没有后端时的那条路）。 */
  function downloadCSV(name, rows) {
    saveTextFile(name, buildCSV(rows));
  }

  /*
   * 从后端取一份 CSV 再触发下载（线上态）。
   *
   * ⚠️ **必须走 blob()，不能走 text()。**
   *
   * 后端在 CSV 开头写了 UTF-8 BOM（没有它 Excel 打开中文是乱码），
   * 而 `Response.text()` 按规范会把开头的 BOM **吃掉** —— 那是 "UTF-8 decode"
   * 算法的一部分，不是 bug，也不会有任何提示。于是后端写了、SDK 取的时候没了，
   * 存下来的文件没有 BOM。
   *
   * 2026-09-28 真机上量出来的：后端 `export.csv` 的字节流第一个字符是 BOM，
   * 而浏览器里下载到的 blob 没有。用户拿 Excel 一开，中文全是乱码 ——
   * 而预览态那条（downloadCSV → buildCSV）带 BOM，两态行为不一致。
   *
   * blob() 不解码、不重编码，服务端发什么就存什么，顺带也省了一次
   * 整份字符串在内存里的往返。
   */
  function downloadServerCSV(path, name) {
    return requestRaw('GET', path, null).then(function (res) {
      return res.blob().then(function (blob) {
        saveBlobFile(name, blob);
        return { ok: true };
      });
    });
  }

  // ── CSV 解析（导入这一侧）──
  //
  // 解析只在 JS 里有一份：预览态没有后端，而导入在预览里同样要能用
  //（五件套的第三件）。再在 Go 里写第二份的话，两份对引号、BOM、换行的
  // 处置迟早分叉，而分叉的症状是"预览里导进去了，线上少了两行"。
  // 所以后端那条接口收的是**已经解析好的行**，不是 CSV 原文。

  /**
   * 解析 CSV 文本 → [{ cells: [...], line: 第几行 }]。
   *
   * 要吃掉的四件事，每一件都对应一种真实文件：
   *
   *	BOM            Excel 的「CSV UTF-8」一定带
   *	CRLF / CR / LF Windows、旧 Mac、Unix 各一种
   *	""             单元格里的引号转义
   *	跨行的单元格    一段带换行的备注，整段包在一对引号里
   *
   * line 是它在**原始文件里**的行号，不是第几条记录 —— 失败提示要指回
   * 用户手上那一行，而表头、空行、跨行的单元格都会让这两个数字对不上。
   */
  function parseCSV(text) {
    text = String(text == null ? '' : text);
    if (text.charAt(0) === CSV_BOM) text = text.slice(1);

    var rows = [];
    var cells = [];
    var cell = '';
    var inQuotes = false;
    var line = 1;
    var rowLine = 1;
    var i = 0;

    function endRow() {
      cells.push(cell);
      rows.push({ cells: cells, line: rowLine });
      cells = [];
      cell = '';
      rowLine = line;
    }

    while (i < text.length) {
      var ch = text.charAt(i);
      if (inQuotes) {
        if (ch === '"') {
          if (text.charAt(i + 1) === '"') { cell += '"'; i += 2; continue; }
          inQuotes = false; i++; continue;
        }
        // 引号里的换行是单元格内容的一部分，但行号照样要走 ——
        // 不走的话，一个带三行备注的记录会让后面所有的行号都错位。
        if (ch === '\r') {
          if (text.charAt(i + 1) === '\n') i++;
          cell += '\n'; line++; i++; continue;
        }
        if (ch === '\n') { cell += '\n'; line++; i++; continue; }
        cell += ch; i++; continue;
      }
      if (ch === '"' && cell === '') { inQuotes = true; i++; continue; }
      if (ch === ',') { cells.push(cell); cell = ''; i++; continue; }
      if (ch === '\r') {
        if (text.charAt(i + 1) === '\n') i++;
        line++; i++; endRow(); continue;
      }
      if (ch === '\n') { line++; i++; endRow(); continue; }
      cell += ch; i++;
    }
    endRow();

    // 文件末尾那几个空行：Excel 很爱留，它们不是数据。
    while (rows.length && rows[rows.length - 1].cells.length === 1 &&
      rows[rows.length - 1].cells[0] === '') {
      rows.pop();
    }
    return rows;
  }

  /**
   * 一个单元格还原成什么值。
   *
   * ## CSV 里没有类型，而这件事会真的坏掉东西
   *
   * 存进去的 `{ n: 12 }` 和 `{ n: '12' }` 导出来是同一个格子。导回来时猜错
   * 的代价不对称，两边都很难看：
   *
   *	该是数字却成了字符串  →  a.amount + b.amount 变成 "1020"，
   *	                        金额、分数、库存**悄悄算错**，页面不报错
   *	该是字符串却成了数字  →  phone.slice(0,3) 当场 TypeError，页面点不动；
   *	                        007 变成 7、长身份证号丢精度，而且找不回来
   *
   * ## 所以先看这个集合里**已经有的数据**是什么类型
   *
   * hint 由调用方从内存镜像里算出来（columnTypeHints）。「把导出的那份
   * 改一改再导回去」是这项能力最主要的用法，而那时候参照物就在库里 ——
   * 有参照就不用猜，phone 本来是字符串就还它字符串。
   *
   * 没有参照时（导进一个空集合）才按看起来的样子猜，而且**数字那一条是
   * 有条件的**：只有 String(Number(s)) === s 才当数字。这一条挡住了
   * 前导零和超长数字 —— 它们转回去对不上，一律留作字符串。
   */
  function cellValue(s, hint) {
    if (hint === 'string') return s;
    if (hint === 'boolean') {
      if (s === 'true') return true;
      if (s === 'false') return false;
      return s;
    }
    if (hint === 'number') {
      var hn = Number(s);
      return (s !== '' && isFinite(hn)) ? hn : s;
    }
    if (s === 'true') return true;
    if (s === 'false') return false;
    var c = s.charAt(0);
    if (c === '{' || c === '[') {
      try { return JSON.parse(s); } catch (e) { return s; }
    }
    if (/^-?\d+(\.\d+)?$/.test(s)) {
      var n = Number(s);
      if (String(n) === s) return n;
    }
    return s;
  }

  /**
   * 这个集合里已有数据的各列是什么类型 → { 列名: 'string'|'number'|… }。
   *
   * 只看内存镜像（线上态是启动快照那 500 条，预览态是本地全部）。够用：
   * 它只是个提示，拿不到就退回按样子猜。同一列里出现两种类型时不给提示 ——
   * 那种数据本来就没有"正确的类型"可言。
   */
  function columnTypeHints(scope, collection) {
    var b = (mirror[scope] || {})[collection] || {};
    var hints = {};
    var keys = Object.keys(b);
    for (var i = 0; i < keys.length && i < 100; i++) {
      var v = b[keys[i]] && b[keys[i]].value;
      if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
      for (var k in v) {
        if (!Object.prototype.hasOwnProperty.call(v, k)) continue;
        if (v[k] === null || v[k] === undefined) continue;
        var t = typeof v[k];
        if (t === 'object') t = 'json';
        if (hints[k] === undefined) hints[k] = t;
        else if (hints[k] !== t) hints[k] = '';   // 两种类型都出现过，不猜
      }
    }
    return hints;
  }

  /**
   * CSV 文本 → 待导入的行。
   *
   * 三条处置规则，写在这里也写进能力说明：
   *
   *   - **整行全空**：跳过，不计数（Excel 常在末尾留几行）；
   *   - **格子比表头少**：按空补齐，不算失败（导出时行尾的空格子常被省掉）；
   *   - **格子比表头多**：整行算失败，并说明多半是引号没配对 —— 那时候
   *     后面的内容已经串位了，猜着导进去比不导糟得多。
   *
   * 空单元格**不写进值里**：CSV 里分不出"空字符串"和"没有这个字段"，
   * 而并集表头会让每一行都带上别人的字段名。一律写空的话，每条记录都会
   * 凭空长出十几个空字段。
   */
  function csvToRows(text, hints) {
    hints = hints || {};
    var raw = parseCSV(text);
    var out = { rows: [], columns: [], errors: [], emptyLines: 0 };
    if (!raw.length) return out;

    var headers = raw[0].cells.map(function (h) { return String(h).trim(); });
    out.columns = headers;
    var keyIdx = -1;
    for (var h = 0; h < headers.length; h++) {
      if (keyIdx < 0 && headers[h].toLowerCase() === 'key') keyIdx = h;
    }

    for (var r = 1; r < raw.length; r++) {
      var cells = raw[r].cells;
      var line = raw[r].line;

      var blank = true;
      for (var c = 0; c < cells.length; c++) {
        if (String(cells[c]).trim() !== '') { blank = false; break; }
      }
      if (blank) { out.emptyLines++; continue; }

      if (cells.length > headers.length) {
        out.errors.push({
          line: line, key: '',
          message: '这一行有 ' + cells.length + ' 个格子，比表头多 ' +
            (cells.length - headers.length) + ' 个（多半是某个单元格里的引号没配对）'
        });
        continue;
      }

      var key = keyIdx >= 0 ? String(cells[keyIdx] == null ? '' : cells[keyIdx]).trim() : '';
      var obj = {};
      var fields = 0;
      var scalar;
      var hasScalar = false;
      for (var j = 0; j < headers.length; j++) {
        if (j === keyIdx || headers[j] === '') continue;
        var text2 = cells[j] === undefined ? '' : String(cells[j]);
        if (text2 === '') continue;          // 空格子不写进去，见上面那段
        if (headers[j] === 'value') { scalar = cellValue(text2, hints[headers[j]]); hasScalar = true; continue; }
        obj[headers[j]] = cellValue(text2, hints[headers[j]]);
        fields++;
      }
      // 只有 value 一列有内容 → 这条记录本来就不是对象（导出时它落在 value 列）。
      var value = (fields === 0 && hasScalar) ? scalar : obj;
      if (fields > 0 && hasScalar) value.value = scalar;
      out.rows.push({ key: key, value: value, line: line });
    }
    return out;
  }

  /** importMaxRows 与服务端 importRowLimit 同一个数，改一处要改两处。 */
  var importMaxRows = 2000;
  /** importMaxBytes 文件本身的上限。2000 行 × 几百字节远在它之下。 */
  var importMaxBytes = 8 * 1024 * 1024;

  /**
   * 读一个文本文件。
   *
   * **先按 UTF-8 读，出现替换字符就再按 GBK 读一遍。** 这一步不是讲究：
   * Excel 中文版里「另存为 CSV」出来的是 **GBK**（只有「CSV UTF-8」那一项
   * 才是 UTF-8）。按 UTF-8 硬读一份 GBK 文件，得到的是一屏问号 ——
   * 而它会被原样导进库里，用户要到打开产品才发现所有中文都坏了。
   */
  function readTextFile(file) {
    function readAs(enc) {
      return new Promise(function (resolve, reject) {
        try {
          var fr = new FileReader();
          fr.onload = function () { resolve(String(fr.result == null ? '' : fr.result)); };
          fr.onerror = function () { reject(ApsError('bad_request', '这个文件读不出来，换一个试试', 400)); };
          fr.readAsText(file, enc);
        } catch (e) {
          reject(ApsError('bad_request', '这个文件读不出来，换一个试试', 400));
        }
      });
    }
    return readAs('utf-8').then(function (text) {
      if (text.indexOf('\uFFFD') < 0) return text;
      return readAs('gbk').then(function (gbk) {
        // GBK 那一遍要是更干净就用它；两遍都是乱码就还给 UTF-8 那份
        //（至少 ASCII 部分是对的，用户能从预览里看出文件有问题）。
        return gbk.indexOf('\uFFFD') < 0 ? gbk : text;
      }, function () { return text; });
    });
  }

  /** 把导入结果规整成一个形状 —— 预览态与线上态必须一字不差。 */
  function normalizeImportResult(res, parsed, dryRun, mode) {
    res = res || {};
    var errors = (res.errors || []).concat(parsed.errors);
    errors.sort(function (a, b) { return (a.line || 0) - (b.line || 0); });
    return {
      dryRun: !!dryRun,
      total: parsed.rows.length + parsed.errors.length,
      created: res.created || 0,
      overwritten: res.overwritten || 0,
      skipped: res.skipped || 0,
      failed: (res.failed || 0) + parsed.errors.length,
      duplicates: res.duplicates || 0,
      emptyLines: parsed.emptyLines,
      columns: parsed.columns,
      mode: mode,
      errors: errors
    };
  }

  /** importCSV 的共用实现。scope 决定它写到哪个域。 */
  function runImportCSV(scope, file, collection, opts) {
    opts = opts || {};
    var dryRun = !!opts.dryRun;
    var mode = opts.onConflict === 'skip' ? 'skip' : 'overwrite';

    if (!file) return Promise.reject(ApsError('bad_request', '没有选择要导入的文件', 400));
    if (!collection || typeof collection !== 'string') {
      return Promise.reject(ApsError('bad_request', '没有说要导入到哪个集合', 400));
    }
    if (file.size > importMaxBytes) {
      return Promise.reject(ApsError('payload_too_large',
        '这个文件太大了（最多 8MB），请拆成几份分次导入', 413));
    }

    return readTextFile(file).then(function (text) {
      // 类型提示取自这个集合里已有的数据：「把导出的那份改一改再导回去」
      // 是主要用法，那时候参照物就在库里，不用猜。见 cellValue 的说明。
      var parsed = csvToRows(text, columnTypeHints(scope, collection));
      if (!parsed.rows.length && !parsed.errors.length) {
        throw ApsError('bad_request',
          '这个文件里没有可以导入的数据行（第一行要是表头，从第二行起才是数据）', 400);
      }
      if (parsed.rows.length > importMaxRows) {
        throw ApsError('payload_too_large',
          '一次最多导入 ' + importMaxRows + ' 行，这份有 ' + parsed.rows.length +
          ' 行。请拆成几份分次导入 —— 一次写太多会让整个产品在导入期间没有反应', 413);
      }
      if (!parsed.rows.length) {
        // 全是坏行。不打网络，直接把原因回给产物 —— 它该把 errors 显示出来。
        return normalizeImportResult({}, parsed, dryRun, mode);
      }

      var payload = { rows: parsed.rows, dry_run: dryRun, mode: mode };
      var call = isLocal('data')
        ? local.importData(scope, localScopeOwner(scope), collection, parsed.rows, mode === 'skip', dryRun)
        : request('POST', dataPath(scope, collection) + '/import', payload);

      return call.then(function (res) {
        var out = normalizeImportResult(res, parsed, dryRun, mode);
        // 真导完要把内存镜像刷一遍，否则 aps.db.list() 里看不到刚导进来的
        // 那些 —— 用户会以为导入没成功，再导一次（然后又覆盖一遍）。
        if (dryRun) return out;
        return loadSnapshot().then(function () { return out; });
      });
    });
  }


  // ── 地图跳转导航 ──────────────────────────────────────────
  //
  // 这一项**没有后端**。方案（五「地图与位置」）定的是「只做跳转导航，
  // 不做内嵌地图（跳转不需要 key、不需要配额）」—— 整件事就是拼一个高德/
  // 百度的链接再跳过去，服务端插不上手。aps-backend 里没有 /api/maps/*，
  // 那个能力常量存在的唯一目的是让 /api/meta 报出 maps（老产物靠它判断开没开）。
  // 2026-10-10 起这一族始终挂着，开关不影响它。
  //
  // 于是这一项在**预览态与线上态的行为几乎一模一样**，这在六项能力里是
  // 唯一一个 —— 别的能力预览态都得另造一套语义。
  //
  // ## 坐标系：口径是 GCJ-02，另外两种由 SDK 转
  //
  // 这是这一项唯一的真问题。中国境内同时有三套坐标：
  //
  //	WGS-84   GPS 原始值，navigator.geolocation 给的就是它
  //	GCJ-02   国测局偏移后的"火星坐标"，高德 / 腾讯 / 谷歌中国用它
  //	BD-09    百度在 GCJ-02 上再偏一次
  //
  // 三者在同一个点上能差出**几百米**——足够把人导到马路对面的另一个小区。
  // 装作没这回事的代价不是报错，是用户按着导航走到了错的地方。
  //
  // 所以：**默认口径是 GCJ-02**（lat / lng 不特别说明时按高德那一套解释）。
  // 选它而不是 WGS-84 的理由是"用户手上的数据多半就是它"——从高德、腾讯
  // 地图上复制来的坐标，以及大多数国内地址库里的坐标，都是 GCJ-02。
  //
  // 另外两种不是让产物自己去换算，SDK 直接认：
  //
  //	{ coordType: 'wgs84' }   浏览器定位拿到的 → SDK 转成 GCJ-02（公开算法，米级近似）
  //	{ coordType: 'bd09' }    从百度地图上复制来的 → SDK 先转回 GCJ-02
  //
  // 而生成百度链接时**一定**会再从 GCJ-02 转成 BD-09 —— 不转的话，
  // 同一个点在高德上是对的、在百度上偏出去两三百米，而两边都不报错。
  //
  // WGS-84 ↔ GCJ-02 那一步是公开的近似算法（偏移量本身是保密的），
  // 误差在几米量级，对"把人导到门口"这件事足够了。这一点要如实写进能力说明。

  var MAPS_A = 6378245.0;            // 克拉索夫斯基椭球长半轴
  var MAPS_EE = 0.00669342162296594323; // 第一偏心率平方
  var MAPS_BD = Math.PI * 3000.0 / 180.0;

  /** 境外不做偏移：GCJ-02 只在中国境内定义，境外原样就是 WGS-84。 */
  function outOfChina(lat, lng) {
    return !(lng > 73.66 && lng < 135.05 && lat > 3.86 && lat < 53.55);
  }

  function gcjLat(x, y) {
    var ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y +
      0.2 * Math.sqrt(Math.abs(x));
    ret += (20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0 / 3.0;
    ret += (20.0 * Math.sin(y * Math.PI) + 40.0 * Math.sin(y / 3.0 * Math.PI)) * 2.0 / 3.0;
    ret += (160.0 * Math.sin(y / 12.0 * Math.PI) + 320 * Math.sin(y * Math.PI / 30.0)) * 2.0 / 3.0;
    return ret;
  }

  function gcjLng(x, y) {
    var ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y +
      0.1 * Math.sqrt(Math.abs(x));
    ret += (20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0 / 3.0;
    ret += (20.0 * Math.sin(x * Math.PI) + 40.0 * Math.sin(x / 3.0 * Math.PI)) * 2.0 / 3.0;
    ret += (150.0 * Math.sin(x / 12.0 * Math.PI) + 300.0 * Math.sin(x / 30.0 * Math.PI)) * 2.0 / 3.0;
    return ret;
  }

  /** WGS-84 → GCJ-02（公开的近似算法，米级误差）。 */
  function wgs84ToGcj02(lat, lng) {
    if (outOfChina(lat, lng)) return [lat, lng];
    var dLat = gcjLat(lng - 105.0, lat - 35.0);
    var dLng = gcjLng(lng - 105.0, lat - 35.0);
    var radLat = lat / 180.0 * Math.PI;
    var magic = Math.sin(radLat);
    magic = 1 - MAPS_EE * magic * magic;
    var sqrtMagic = Math.sqrt(magic);
    dLat = (dLat * 180.0) / ((MAPS_A * (1 - MAPS_EE)) / (magic * sqrtMagic) * Math.PI);
    dLng = (dLng * 180.0) / (MAPS_A / sqrtMagic * Math.cos(radLat) * Math.PI);
    return [lat + dLat, lng + dLng];
  }

  /** GCJ-02 → BD-09（百度公开的精确公式，不是近似）。 */
  function gcj02ToBd09(lat, lng) {
    var z = Math.sqrt(lng * lng + lat * lat) + 0.00002 * Math.sin(lat * MAPS_BD);
    var theta = Math.atan2(lat, lng) + 0.000003 * Math.cos(lng * MAPS_BD);
    return [z * Math.sin(theta) + 0.006, z * Math.cos(theta) + 0.0065];
  }

  /** BD-09 → GCJ-02。 */
  function bd09ToGcj02(lat, lng) {
    var x = lng - 0.0065;
    var y = lat - 0.006;
    var z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * MAPS_BD);
    var theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * MAPS_BD);
    return [z * Math.sin(theta), z * Math.cos(theta)];
  }

  /** 把任意口径的坐标归一成 GCJ-02。 */
  function toGcj02(lat, lng, coordType) {
    var t = String(coordType || 'gcj02').toLowerCase();
    if (t === 'wgs84' || t === 'gps' || t === 'wgs-84') return wgs84ToGcj02(lat, lng);
    if (t === 'bd09' || t === 'bd09ll' || t === 'baidu') return bd09ToGcj02(lat, lng);
    return [lat, lng];
  }

  /**
   * 是不是手机。
   *
   * 判不出来一律当电脑 —— 电脑走网页版，而网页版**在哪儿都打得开**，
   * 是安全的那一边。反过来（判不出来就试着唤起 App）的话，
   * 在一台没装高德的电脑上点导航就是一个打不开的 scheme。
   */
  function isMobileUA() {
    var ua = '';
    try { ua = (global.navigator && global.navigator.userAgent) || ''; } catch (e) { ua = ''; }
    if (!ua) return false;
    return /android|iphone|ipad|ipod|harmony|windows phone|mobile/i.test(ua);
  }

  /** 出行方式：产物这边四个词，两家地图各自的写法在这里对上。 */
  var MAPS_MODE = {
    car: { amap: 'car', baidu: 'driving' },
    walk: { amap: 'walk', baidu: 'walking' },
    bus: { amap: 'bus', baidu: 'transit' },
    ride: { amap: 'ride', baidu: 'riding' }
  };

  function enc(v) { return encodeURIComponent(String(v == null ? '' : v)); }

  /**
   * 拼一个地图链接。
   *
   * ## 为什么用 uri.amap.com / api.map.baidu.com 这种 https 页面，
   * ## 而不是 androidamap:// 这类 scheme
   *
   * scheme 是"唤起 App"最直接的办法，也是最容易**点了没反应**的办法：
   * 手机上没装那个 App 的话，浏览器既不跳转也不报错，而 JS 这边收不到
   * 任何回调 —— 于是要靠"设一个 1.5 秒的定时器，没跳走就认为失败"这种
   * 猜法，而它在后台标签页、在微信里、在 iOS 的不同版本上表现都不一样。
   *
   * 两家官方的 URI 页面替我们做了这件事：在手机上它自己去尝试唤起 App
   *（callnative=1），唤不起就留在网页版；在电脑上它就是网页版。
   * 一个 https 地址覆盖所有情况，而且**永远有东西打开**。
   */
  function buildMapURL(dest, opts) {
    opts = opts || {};
    var provider = String(opts.provider || 'amap').toLowerCase();
    if (provider !== 'baidu') provider = 'amap';
    var modeKey = String(opts.mode || 'car').toLowerCase();
    var mode = MAPS_MODE[modeKey] || MAPS_MODE.car;
    var name = String(dest.name == null ? '' : dest.name).trim();
    var native = isMobileUA() ? '1' : '0';

    var hasCoords = typeof dest.lat === 'number' && typeof dest.lng === 'number' &&
      isFinite(dest.lat) && isFinite(dest.lng);
    var lat, lng;
    if (hasCoords) {
      var g = toGcj02(dest.lat, dest.lng, opts.coordType);
      lat = g[0];
      lng = g[1];
    }

    if (provider === 'baidu') {
      if (!hasCoords) {
        // 只有名字：交给百度自己去搜。src 是两家都要求带的调用方标识。
        return 'https://api.map.baidu.com/geocoder?address=' + enc(name) +
          '&output=html&src=webapp.aps.product';
      }
      var bd = gcj02ToBd09(lat, lng);
      return 'https://api.map.baidu.com/direction?destination=' +
        enc('latlng:' + bd[0].toFixed(6) + ',' + bd[1].toFixed(6) + '|name:' + (name || '目的地')) +
        '&mode=' + mode.baidu + '&coord_type=bd09ll&output=html&src=webapp.aps.product';
    }

    if (!hasCoords) {
      return 'https://uri.amap.com/search?keyword=' + enc(name) +
        '&src=aps.product&callnative=' + native;
    }
    // 高德的 to 是 经度,纬度,名称 —— **经度在前**。写反了不会报错，
    // 只会把人导到地球上另一个地方（北京 116,39 反过来是印度洋）。
    return 'https://uri.amap.com/navigation?to=' +
      enc(lng.toFixed(6)) + ',' + enc(lat.toFixed(6)) + ',' + enc(name || '目的地') +
      '&mode=' + mode.amap + '&coordinate=gaode&src=aps.product&callnative=' + native;
  }

  /** 把 navigate 收到的参数规整成 { name, lat, lng }。 */
  function normalizeDest(dest) {
    // 允许直接传一个地名字符串：模型很爱这么写，而意图一望可知。
    if (typeof dest === 'string') return { name: dest };
    dest = dest || {};
    var lat = dest.lat;
    var lng = dest.lng !== undefined ? dest.lng : (dest.lon !== undefined ? dest.lon : dest.longitude);
    if (lat === undefined) lat = dest.latitude;
    // 字符串形式的经纬度也认：从后端或者 input 里拿出来的常常是字符串，
    // 而 typeof '39.9' !== 'number'，不认的话表现是"有坐标却按名字搜"。
    if (typeof lat === 'string' && lat.trim() !== '') lat = Number(lat);
    if (typeof lng === 'string' && lng.trim() !== '') lng = Number(lng);
    return { name: dest.name || dest.title || dest.address || '', lat: lat, lng: lng };
  }

  /*
   * 把对话里常见的角色别名归一成接口认的三种：system / user / assistant。
   *
   * ## 为什么要在 SDK 里做
   *
   * 2026-10-08 真机：产物把上一轮 AI 的回答以 `role: "ai"` 放进历史 —— 那是它
   * 界面上显示用的角色名，顺手就当成了接口参数。后端只认三种，于是
   * **AI 只有第一句能用，从第二句起每一句都报 400**，界面上显示
   * 「对话里的 role 只能是 system / user / assistant」。真实顾客一定会追问，
   * 这等于整个 AI 能力坏掉。
   *
   * 这是模型写对话界面时最常见的一个错，而且自测时只问一句根本发现不了。
   * 提示词里写了要用 assistant，但不能指望每次生成都照做 —— 在这里把一眼看得出
   * 意图的别名收下来，比让访客撞墙划算。
   *
   * 只收「意图毫不含糊」的那几个；认不出的原样留着，让后端报错 ——
   * 猜错了把 AI 的话当成用户说的，对话会在不知不觉中变味，比报错更糟。
   */
  var CHAT_ROLE_ALIASES = {
    system: 'system',
    user: 'user', me: 'user', human: 'user', customer: 'user', visitor: 'user', guest: 'user',
    assistant: 'assistant', ai: 'assistant', bot: 'assistant', model: 'assistant',
    robot: 'assistant', gpt: 'assistant'
  };
  function normalizeChatRoles(messages) {
    var out = [];
    for (var i = 0; i < messages.length; i++) {
      var m = messages[i] || {};
      var role = typeof m.role === 'string' ? m.role.trim().toLowerCase() : m.role;
      out.push({ role: CHAT_ROLE_ALIASES[role] || m.role, content: m.content });
    }
    return out;
  }

  /**
   * 打开一个外部地址。
   *
   * 返回"到底开没开"。**不做 <a>.click() 的第二次尝试** —— 它与
   * window.open 受同一道限制（用户手势 + sandbox 的 allow-popups），
   * 挡住 open 的场合它一样过不去，而它的返回值**没法判断成没成功**，
   * 于是会把"被拦了"报成"开了"。那正是这项能力最不能有的表现。
   */
  /*
   * 在新窗口里打开一个外部地址，回答"打开了没有"。
   *
   * ## 不能传 'noopener'
   *
   * 原先是 `window.open(url, '_blank', 'noopener')` 再看返回值。按 HTML 规范，
   * **带 noopener 时 window.open 永远返回 null —— 哪怕新窗口真的开了**。
   * 2026-10-08 真机上量到的后果：web 出口每点一次「导航到店」，高德地图确实
   * 打开了，原页面上同时弹着「地图没能打开 —— 浏览器把新窗口拦下来了」。
   * 之前几轮验证没抓到，是因为测试页把 window.open 整个换成了假函数。
   *
   * 改成不带 noopener 打开、拿到窗口后立刻清掉 opener：安全效果一样
   * （新页面拿不到回指本页的引用），返回值却是可信的。同步清掉就够了 ——
   * 那一刻新页面的导航还没开始，没有机会碰 opener。
   *
   * ## 宿主声明
   *
   * 平台出的 Windows 包（WebView2 壳）把所有新窗口都交给系统浏览器，
   * 而按 WebView2 的规则，宿主接管了新窗口又不给它一个 WebView 时，
   * 页面里的 window.open 返回 null。于是 null 在那里的意思是"交给系统了"，
   * 不是"被拦了"。壳在页面加载前声明 `window.__apsHost.opensExternally`，
   * 这里看到它就不误报 —— 显式声明比猜运行环境可靠。
   */
  function openExternal(url) {
    try {
      var w = global.open ? global.open(url, '_blank') : null;
      if (w) {
        try { w.opener = null; } catch (e) { /* 跨源时可能不让写，新页面本来也拿不到 */ }
        return true;
      }
      return !!(global.__apsHost && global.__apsHost.opensExternally);
    } catch (e) {
      // sandbox 里的 iframe（工作台的预览就是）会直接抛 SecurityError。
      return false;
    }
  }

  // ── 本地实现（预览态）─────────────────────────────────────

  var local = (function () {
    /*
     * 预览态的存储层。
     *
     * ## 为什么是 localStorage 而不是 IndexedDB
     *
     * 一开始用的是 IndexedDB —— 容量大、天生异步、结构也更合适。但产物在
     * 「体验与迭代」阶段是跑在工作台的 srcdoc iframe 里的，那个 iframe 的
     * sandbox 刻意不含 allow-same-origin（给了它，AI 生成的代码就能读到平台
     * 自己的 localStorage，含登录 JWT）。代价是 iframe 处于**不透明来源**，
     * IndexedDB 碰一下就抛 SecurityError —— 和 localStorage 是同一个原因。
     *
     * 2026-09-22 实跑时的表现：登录层弹出来了，填完点注册，按钮上直接显示
     * "Failed to execute 'open' on 'IDBFactory'"。
     *
     * 而工作台早就为 localStorage 铺好了路：它注入了一个内存版 shim，并且由
     * 父窗口代为落盘（见前端 utils/studioEditScript.js 的 STORAGE_SHIM）。
     * 所以这里换成 localStorage 不只是"能用"，还白拿了持久化 —— 用户在预览里
     * 注册的账号、填的报名，刷新之后还在。
     *
     * 容量不是问题：预览态存的是几个账号和几条试用数据，而产物开了云端数据
     * 之后本来就不该再往 localStorage 里塞业务数据（工程师提示词里明确禁止）。
     *
     * 独立打开产物 HTML（下载下来双击）时走的也是这条路，原生 localStorage，
     * 一样能用。
     */
    var NS = 'aps-preview:';
    var mem = {}; // localStorage 整个不可用时的最后兜底（无痕模式、配额满）

    function readRaw(name) {
      try {
        var s = localStorage.getItem(NS + name);
        return s ? JSON.parse(s) : null;
      } catch (e) {
        return mem[name] !== undefined ? mem[name] : null;
      }
    }

    function writeRaw(name, value) {
      mem[name] = value;
      try {
        localStorage.setItem(NS + name, JSON.stringify(value));
      } catch (e) {
        // 写不进去就只留在内存里。不往上抛：预览态的数据掉了是可惜，
        // 让整个产物打不开才是事故。
      }
    }

    /** 所有读写都包成 Promise —— 对外接口必须和线上那套一模一样。 */
    function read(name, fallback) {
      var v = readRaw(name);
      return Promise.resolve(v === null || v === undefined ? fallback : v);
    }
    function write(name, value) {
      writeRaw(name, value);
      return Promise.resolve();
    }
    /**
     * 读-改-写在同一段同步代码里做完，中间不让出执行权。
     *
     * 不能写成 read().then(改).then(write)：同一时刻连着两次保存（产物里
     * 很常见，比如批量勾选、一次存几条），两次都先读到旧的整张表，
     * 后写的那次会把前一次整个盖掉 —— 数据悄悄丢了，刷新才发现。
     * 能力关着时线上访客也走这里，丢的是真数据。
     * fn 抛错时不写，原样变成 rejected。
     */
    function mutate(name, fallback, fn) {
      try {
        var v = readRaw(name);
        var cur = v === null || v === undefined ? fallback : v;
        var out = fn(cur);
        writeRaw(name, cur);
        return Promise.resolve(out);
      } catch (e) {
        return Promise.reject(e);
      }
    }

    function users() { return read('users', []); }
    function pub(u) {
      // 对外一律不带密码 —— 线上那条接口也不带
      return u && { id: u.id, username: u.username, role: u.role, created_at: u.created_at };
    }

    return {
      register: function (username, password) {
        var ci = String(username).toLowerCase();
        return mutate('users', [], function (list) {
          for (var i = 0; i < list.length; i++) {
            if (list[i].username_ci === ci) {
              throw ApsError('bad_request', '这个用户名已经有人用了，换一个吧', 400);
            }
          }
          // 与线上同一条规则：第一个注册的人是 admin。
          var user = {
            id: list.length ? list[list.length - 1].id + 1 : 1,
            username: username,
            username_ci: ci,
            password: password,
            role: list.length === 0 ? 'admin' : 'user',
            created_at: Math.floor(Date.now() / 1000)
          };
          list.push(user);
          return pub(user);
        });
      },
      login: function (username, password) {
        var ci = String(username).toLowerCase();
        return users().then(function (list) {
          for (var i = 0; i < list.length; i++) {
            if (list[i].username_ci === ci && list[i].password === password) return pub(list[i]);
          }
          // 与线上一致：不区分"用户不存在"与"密码错"。
          throw ApsError('unauthorized', '用户名或密码不对', 401);
        });
      },
      saveSession: function (user) { return write('session', user); },
      loadSession: function () { return read('session', null); },
      clearSession: function () { return write('session', null); },

      /**
       * 预览态的数据存取。**按 scope + userId 分区** —— 这一条是本地实现
       * 必须"同语义"而不是"假装成功"的关键：分了区，用户在预览里注册两个
       * 账号就能验证数据是不是真的分开；不分区，这件事到线上才会被发现。
       */
      saveData: function (scope, userId, collection, key, value, remove) {
        var id = scope + '|' + (userId || 0) + '|' + collection + '|' + key;
        return mutate('data', {}, function (all) {
          if (remove) delete all[id];
          else all[id] = { scope: scope, owner: userId || 0, collection: collection, key: key, value: value };
        });
      },
      /**
       * 预览态的批量导入。
       *
       * 五件套里最容易漏的第三件。这里**必须与线上同一套语义** ——
       * 同样分新增/覆盖/跳过、同样认文件内重复的键、dryRun 同样一个字都不写。
       * 少了它，用户在体验阶段点「导入」拿到的是一个 404；
       * 而只 resolve 一个 ok 的话，他验不了"这次会覆盖几条"，
       * 而那恰恰是这项能力唯一需要在导之前看清楚的东西。
       *
       * 与服务端那边（store.ImportRecords）逐行对位，包括 written 那张表：
       * dryRun 不写库，同一个键在文件里出现两次时第二次查不到"刚写进去的
       * 那条"，不记一笔的话预览会说"新增 2 条"而实际只有 1 条。
       */
      importData: function (scope, userId, collection, rows, skipExisting, dryRun) {
        function apply(all) {
          var res = { created: 0, overwritten: 0, skipped: 0, duplicates: 0, failed: 0, errors: [] };
          var written = {};
          var owner = userId || 0;
          for (var i = 0; i < rows.length; i++) {
            var row = rows[i];
            var key = String(row.key == null ? '' : row.key).trim();
            if (!key) {
              // 线上那边由服务端生成（与表单提交同一套：时间戳在前，
              // 按 key 升序就是导入顺序）。预览里没有服务端，同样的形状
              // 自己生成一个 —— 加序号是为了同一毫秒的两行不撞号。
              key = 'i' + Date.now().toString(36) + i.toString(36) +
                Math.random().toString(36).slice(2, 6);
            }
            var id = scope + '|' + owner + '|' + collection + '|' + key;
            var dup = !!written[key];
            if (dup) res.duplicates++;
            var exists = dup || Object.prototype.hasOwnProperty.call(all, id);
            if (exists && skipExisting) { res.skipped++; continue; }
            if (exists) res.overwritten++; else res.created++;
            written[key] = true;
            if (dryRun) continue;
            all[id] = {
              scope: scope, owner: owner, collection: collection,
              key: key, value: row.value
            };
          }
          return res;
        }
        // dryRun 只读不写；真导入与单条保存一样在同一段同步代码里读改写
        return dryRun ? read('data', {}).then(apply) : mutate('data', {}, apply);
      },

      loadData: function (scope, userId) {
        var prefix = scope + '|' + (userId || 0) + '|';
        return read('data', {}).then(function (all) {
          var out = {};
          for (var id in all) {
            if (!Object.prototype.hasOwnProperty.call(all, id)) continue;
            if (id.indexOf(prefix) !== 0) continue;
            var row = all[id];
            if (!out[row.collection]) out[row.collection] = {};
            out[row.collection][row.key] = { value: row.value, version: 0 };
          }
          return out;
        });
      },

      /*
       * 以下四个是管理台在预览态的数据来源。
       *
       * 补它们的原因：产物的管理台（用户列表、改角色、重置密码、应用设置）
       * 原先在预览里没有本地实现，直接打了真后端 —— 平台上没有那些接口，
       * 于是 404 + ApsError。而「管理员能看到所有人」往往就是用户做这个产品的
       * 全部目的，他在体验与迭代阶段第一个要点的就是那一块。
       *
       * 语义与线上保持一致（同一条 admin 判定、同一条首个用户是管理员的规则），
       * 这样"在预览里试出来是对的"才有意义。
       */
      listUsers: function () {
        return users().then(function (list) { return list.map(pub); });
      },
      updateUser: function (userId, patch) {
        var id = Number(userId);
        return mutate('users', [], function (list) {
          for (var i = 0; i < list.length; i++) {
            if (list[i].id !== id) continue;
            for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) list[i][k] = patch[k];
            return pub(list[i]);
          }
          throw ApsError('not_found', '没有这个用户', 404);
        });
      },
      loadSettings: function () { return read('settings', {}); },
      /** 改一项设置：同样在一段同步代码里读改写，连着改两项不会互相盖掉。 */
      setSetting: function (key, value) {
        return mutate('settings', {}, function (all) { all[key] = value; });
      },

      /**
       * 预览态的文件上传。
       *
       * 存成 data URL 放进 localStorage —— 预览里没有后端，但这项能力必须
       * **真的能验**：用户要能在预览里传一张图、看到它显示出来，
       * 否则"文件存储"这一项在体验阶段就是个摆设，他要到发布之后才知道行不行。
       *
       * 与线上的差别只有一处：线上返回 /api/files/xxx，这里返回 data URL。
       * 两者都能直接放进 <img src>，产物代码一个字都不用改。
       *
       * 预览态刻意留了个更小的上限：data URL 比原文件大三分之一，
       * 而 localStorage 只有几 MB —— 传一张手机原图就能把它撑满，
       * 之后这个应用的所有数据都会开始保存失败。这个限制正好也逼着
       * 产物去做压缩，而压缩在线上同样是必需的。
       */
      saveFile: function (file) {
        var MAX_PREVIEW = 2 * 1024 * 1024;
        if (file.size > MAX_PREVIEW) {
          return Promise.reject(ApsError(
            'payload_too_large',
            '预览里单张图不能超过 2MB（上线后可以到 10MB）。先压缩一下再试。'));
        }
        var ext = (file.name || '').toLowerCase().replace(/^.*\./, '');
        if (['html', 'htm', 'svg', 'js'].indexOf(ext) >= 0) {
          return Promise.reject(ApsError('bad_request', '这种文件不能上传'));
        }
        return new Promise(function (resolve, reject) {
          var fr = new FileReader();
          fr.onload = function () {
            resolve({
              name: file.name,
              // 线上回的 original_name 是"用户那个文件原本的名字"，预览态
              // 这里本来就是原名，照样给一份 —— 少了它，产物在预览里显示
              // 文件名是好的，一发布就变成 undefined。
              original_name: file.name,
              url: fr.result,          // data URL，直接能进 <img src>
              size: file.size,
              content_type: file.type,
              uploaded_at: Math.floor(Date.now() / 1000)
            });
          };
          fr.onerror = function () { reject(ApsError('server_error', '读取文件失败')); };
          fr.readAsDataURL(file);
        });
      },

      /**
       * 预览态的 AI 对话 —— 方案 2.5 的「预置示例响应」。
       *
       * ## 为什么不能省掉这一件
       *
       * 每项能力是五件套，第三件（SDK 本地实现）最容易漏，而漏了的表现是
       * **预览当天就断**：预览里没有后端，产物一调 aps.ai.chat 就打到平台上
       * 一个不存在的接口，拿 404 抛 ApsError。用户在体验阶段点开他产品的
       * 主功能，看到的是一句报错。
       *
       * ## 为什么不假装成真 AI
       *
       * 这里**做不到**真的调模型：AI 是平台给已发布的应用提供的（平台认的是
       * 应用，费用记在做产品的人名下），预览态没有后端，也就没有那条路。
       * 既然给不了真回答，就不能让它看起来像真回答
       * —— 用户会拿这几句去判断"我这个产品的 AI 好不好用"，然后在发布之后
       * 发现完全是另一回事。
       *
       * 所以回的是**同一套语义、明确标注出处**的示例：形状是 { text }，
       * 与线上一字不差（产物代码一个字都不用改），而内容第一句就说明它是
       * 预览里的示例。
       *
       * ## 为什么要故意慢 700 毫秒
       *
       * AI 是这一族里唯一"明显要等"的能力，而产物必须为此做一个"正在思考"
       * 的状态（提示词里写死了）。立刻返回的话，那个状态在预览里根本不会
       * 出现一帧 —— 用户验不到它，我们也看不出产物有没有做。
       */
      aiChat: function (messages) {
        var last = '';
        for (var i = messages.length - 1; i >= 0; i--) {
          if (messages[i] && messages[i].role !== 'assistant' && messages[i].content) {
            last = String(messages[i].content);
            break;
          }
        }
        if (last.length > 60) last = last.slice(0, 60) + '…';

        var text = '【预览里的示例回答，不是真的 AI】\n' +
          (last ? '你问的是：「' + last + '」\n' : '') +
          '产品发布之后，这里会直接换成真实的 AI 回答，不用另外设置什么；' +
          '平台还会自动把这个产品的信息带给 AI，让它知道自己在为谁回答。' +
          '现在这一段只是用来看界面：提问框、正在思考的状态、' +
          '回答怎么显示、失败了怎么提示。';

        return new Promise(function (resolve) {
          setTimeout(function () { resolve({ text: text, model: 'preview' }); }, 700);
        });
      },

      /**
       * 预览态的「发通知」。
       *
       * ## 不能假装成功，也不能真的发信
       *
       * 预览里没有后端、更没有 SMTP（那是管理员发布之后才填的）。
       * 两种偷懒的做法都不行：
       *
       *   - 直接 resolve({ok:true})：产物点完按钮什么都不发生，
       *     用户以为自己的代码没写对，实际是预览里本来就看不到；
       *   - reject 一个错误：那会让 SDK 弹一句"发送失败"，
       *     而这时候什么都没错。
       *
       * 所以这里**真的在页面上弹一条看得见的提示**（用 SDK 自带的 toast），
       * 内容就是那封信的标题与正文，并明说这是预览、真发邮件要发布之后。
       * 用户由此能验到的是对的那几件事：按钮点得动、标题和正文拼对了、
       * 什么时机发出去。
       */
      notifySend: function (title, body) {
        var line = '📧 [预览] 这里会发一封邮件：' + String(title || '');
        if (body) line += '\n' + String(body);
        toast(line + '\n（预览里不会真的发信，产品发布、管理员填好邮箱之后才会）');
        return Promise.resolve({ ok: true, preview: true });
      },

      /**
       * 预览态的定时提醒 —— **这一件必须真的能排、能列、到点真的响**。
       *
       * ## 为什么不能像 send 那样只弹一句
       *
       * "定时"这件事的全部价值在于"到点了真的会发生什么"。如果预览里
       * 排完就没下文，用户在体验阶段**根本验不了它**：他不知道自己算的
       * 时间对不对、重复设得对不对、界面上那个列表画得对不对 ——
       * 要等到发布之后、等到明天早上八点，才发现排错了。
       *
       * 所以预览态给的是一套真实现：存 localStorage（刷新还在），
       * 用 setTimeout 到点触发，触发时弹 toast。
       *
       * ## 与线上一致的地方，和一处刻意的不同
       *
       * 一致：接口形状、id、列表字段、取消语义、以及**迟到会被标出来**
       * （关掉页面再打开，错过的那条会带着「迟到」补弹一次 —— 这正好
       * 让用户在预览里就体会到线上那个"容器休眠要等下次打开才补发"的局限）。
       *
       * 不同：线上发的是邮件，这里弹的是页面提示。做不到更接近的了，
       * 所以提示语里明说这一点。
       */
      notifySchedule: function (item) {
        return mutate('reminders', [], function (list) {
          var rec = {
            id: 'p' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
            title: item.title,
            body: item.body || '',
            to: item.to || '',
            at: item.at,
            repeat: item.repeat || '',
            status: 'pending',
            attempts: 0,
            last_error: '',
            created_at: Math.floor(Date.now() / 1000),
            preview: true
          };
          list.push(rec);
          return rec;
        }).then(function (rec) {
          localNotify.arm(rec);
          return rec;
        });
      },
      notifyScheduled: function () {
        return read('reminders', []).then(function (list) {
          return list.filter(function (r) { return r.status !== 'canceled'; });
        });
      },
      notifyCancel: function (id) {
        return mutate('reminders', [], function (list) {
          var hit = null;
          for (var i = 0; i < list.length; i++) {
            if (String(list[i].id) === String(id) && list[i].status === 'pending') { hit = list[i]; break; }
          }
          if (!hit) {
            // 与线上同一条：取消一条不存在或已经发过的，回 404 而不是成功。
            throw ApsError('not_found', '没有找到这条提醒，它可能已经发出去或者已经取消了', 404);
          }
          hit.status = 'canceled';
          localNotify.disarm(hit.id);
          return { ok: true };
        });
      },
      /** 更新一条提醒的状态（触发之后调）。 */
      notifyUpdate: function (id, patch) {
        return mutate('reminders', [], function (list) {
          for (var i = 0; i < list.length; i++) {
            if (String(list[i].id) !== String(id)) continue;
            for (var k in patch) {
              if (Object.prototype.hasOwnProperty.call(patch, k)) list[i][k] = patch[k];
            }
            break;
          }
        });
      }
    };
  })();

  // ── 预览态的提醒闹钟 ──────────────────────────────────────
  //
  // 只在预览态活着：线上那边到点是后端的 ticker 在扫（见 aps-backend 的
  // notify_schedule.go），浏览器这边一行代码都不需要。
  //
  // 它要做到的事只有一件 —— 让用户**在预览里就能验"定时"这件事**：
  // 排一条一分钟后的提醒，一分钟后它真的弹出来。少了这个，定时提醒在
  // 体验阶段完全看不见，用户要到发布之后的第二天早上才知道自己排错了。
  var localNotify = (function () {
    /** id → setTimeout 句柄。刷新页面就没了，靠 armAll 重新排。 */
    var timers = {};
    /**
     * 迟到多久要标出来。与后端 notifyLateThreshold 同一个数（2×扫描间隔）。
     *
     * 2026-09-24 从 5 分钟改到 30 秒：原来那个值让"休眠一两分钟之后补发"
     * 的提醒看起来和准点发的一模一样，而那恰恰是最常见的一档。
     * 后端那边的完整理由写在 notify_schedule.go 的 notifyLateThreshold 上。
     */
    var LATE_MS = 30 * 1000;
    /**
     * setTimeout 的延时上限（2^31-1 毫秒，约 24.8 天）。
     * 超过它的话，浏览器会把延时**当成 0 立刻触发** —— 一条排在下个月的
     * 提醒会在打开页面的瞬间弹出来。所以太远的那些干脆不排，
     * 等下次打开页面时再看（那时它可能已经到点，会作为"迟到"补弹）。
     */
    var MAX_DELAY = 2147483647;

    function fmt(ts) {
      try { return new Date(ts).toLocaleString(); } catch (e) { return String(ts); }
    }

    function fire(rec) {
      delete timers[rec.id];
      var late = Date.now() - rec.at > LATE_MS;
      var text = (late ? '⏰ [迟到的提醒] ' : '⏰ ') + String(rec.title || '');
      if (rec.body) text += '\n' + rec.body;
      if (late) {
        // 与线上补发时那封信说的是同一件事：让人一眼看出它迟到了、
        // 原定几点。差别只在这里是页面提示、那里是邮件。
        text += '\n（原定 ' + fmt(rec.at) + '，页面关着的时候提醒不会响，这条是补上的）';
      }
      toast(text + '\n（预览里用页面提示代替邮件；发布之后这条会发到管理员邮箱）');

      var step = rec.repeat === 'daily' ? 86400000 : (rec.repeat === 'weekly' ? 604800000 : 0);
      if (!step) {
        local.notifyUpdate(rec.id, { status: 'sent' });
        return;
      }
      // 重复提醒推到下一个**将来**的时刻，错过的那几次不补一堆。
      var next = rec.at + step;
      while (next <= Date.now()) next += step;
      rec.at = next;
      local.notifyUpdate(rec.id, { at: next });
      arm(rec);
    }

    function arm(rec) {
      if (!rec || rec.status !== 'pending') return;
      disarm(rec.id);
      var delay = rec.at - Date.now();
      if (delay <= 0) { fire(rec); return; }
      if (delay > MAX_DELAY) return;      // 太远，见 MAX_DELAY
      timers[rec.id] = setTimeout(function () { fire(rec); }, delay);
    }

    function disarm(id) {
      if (timers[id]) { clearTimeout(timers[id]); delete timers[id]; }
    }

    /** 页面打开时把还没发的都重新排上（含补弹已经错过的）。 */
    function armAll() {
      return local.notifyScheduled().then(function (list) {
        for (var i = 0; i < list.length; i++) arm(list[i]);
      }).catch(function () { /* 预览态的闹钟排不上不该让产物打不开 */ });
    }

    return { arm: arm, disarm: disarm, armAll: armAll };
  })();

  // ── 为什么这里没有登录界面 ────────────────────────────────
  //
  // 这里曾经有 120 行代码，SDK 自己渲染一个登录弹窗（openLoginLayer），
  // aps.auth.requireLogin() 调它。理由当时写的是"勾了登录的产物哪怕一个按钮
  // 都没有，它也能正常工作"。
  //
  // 2026-09-23 去掉了，因为那条理由本身就是错的：
  //
  //   - **每个产品的界面都不一样**。SDK 画的那个弹窗跟着产物主题色走，
  //     但它的布局、文案、字段、交互一概是固定的 —— 放进任何一个真实产品里
  //     都显得是外来的。
  //   - **它会和产物自己的登录界面打架**。用户在需求阶段就要求过登录的话，
  //     产物里本来就有一个；两个登录入口同时出现，用户不知道该点哪个。
  //   - **"产物里一个按钮都没有"这件事已经在别处拦住了**：勾能力时平台会检查
  //     产物有没有对应的界面入口，没有就问用户要不要补上（见平台侧的
  //     CapabilitiesMissingEntry）。那是产品设计的事，不该由 SDK 兜底。
  //
  // 所以 SDK 现在只提供能力：register / login / logout / user / onChange。
  // 界面归产物，一行 DOM 都不画。
  //
  // 唯一的例外是下面那条 toast —— 它不是业务界面，是错误兜底：模型生成的
  // 产物几乎不写错误处理，不兜的话失败的表现就是"点了没反应"。
  // 产物注册了 onError 就可以完全接管它。

  // SECRET_SETTINGS 密文存储的设置项。与后端 store/settings.go 的同名表一致。
  var SECRET_SETTINGS = ['access.password', 'ai.key', 'smtp.password'];

  /** maskSecret 密钥类只留后四位，与后端 GetSettingMasked 同一条规则。 */
  function maskSecret(key, value) {
    if (SECRET_SETTINGS.indexOf(key) < 0 || !value) return value;
    return value.length <= 4 ? '****' : '****' + value.slice(-4);
  }

  // el 建一个带样式的元素。只服务于下面那条 toast —— SDK 里唯一剩下的 DOM 操作。
  function el(tag, style, text) {
    var n = document.createElement(tag);
    if (style) n.style.cssText = style;
    if (text != null) n.textContent = text;
    return n;
  }

  // ── toast ─────────────────────────────────────────────────

  var toastTimer = null;
  function toast(text) {
    if (!document.body) return;
    var id = 'aps-toast';
    var node = document.getElementById(id);
    if (!node) {
      node = el('div', 'position:fixed;left:50%;bottom:32px;transform:translateX(-50%);' +
        'background:rgba(20,20,20,.92);color:#fff;padding:10px 16px;border-radius:8px;' +
        'font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;' +
        'z-index:2147483100;max-width:80vw;text-align:center;pointer-events:none');
      node.id = id;
      document.body.appendChild(node);
    }
    node.textContent = text;
    node.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.style.display = 'none'; }, 3000);
  }

  // ── auth ──────────────────────────────────────────────────

  /** 切换账号时重载 private —— 上一个账号的数据不能留在界面上。 */
  function reloadPrivate() {
    mirror.private = {};
    return loadSnapshot();
  }

  function notifyChange() {
    for (var i = 0; i < changeHandlers.length; i++) {
      try { changeHandlers[i](state.user); } catch (e) { /* 忽略 */ }
    }
  }

  var api = {
    user: function () { return state.user; },

    register: function (cred) {
      if (isLocal('auth')) {
        return local.register(cred.username, cred.password).then(function (user) {
          return local.saveSession(user).then(function () {
            state.user = user;
            notifyChange();
            return user;
          });
        });
      }
      return request('POST', '/api/auth/register', cred).then(function (data) {
        setToken(data.token);
        state.user = data.user;
        notifyChange();
        return data.user;
      });
    },

    login: function (cred) {
      if (isLocal('auth')) {
        return local.login(cred.username, cred.password).then(function (user) {
          return local.saveSession(user).then(function () {
            state.user = user;
            return reloadPrivate().then(function () {
              notifyChange();
              return user;
            });
          });
        });
      }
      return request('POST', '/api/auth/login', cred).then(function (data) {
        setToken(data.token);
        state.user = data.user;
        return reloadPrivate().then(function () {
          notifyChange();
          return data.user;
        });
      });
    },

    logout: function () {
      var done = isLocal('auth')
        ? local.clearSession()
        : request('POST', '/api/auth/logout').catch(function () { /* 本地也要清掉 */ });
      return done.then(function () {
        setToken('');
        state.user = null;
        // 登出必须清掉 private 镜像：否则下一个人打开界面还能看到上一个人的数据。
        mirror.private = {};
        notifyChange();
      });
    },

    onChange: function (fn) {
      if (typeof fn === 'function') changeHandlers.push(fn);
    }
  };

  // ── 启动 ──────────────────────────────────────────────────

  function parseCaps(list) {
    var out = {};
    (list || []).forEach(function (c) { out[c] = true; });
    return out;
  }

  /** 拉快照填内存镜像。这是 get/set/list 能同步返回的前提（契约约束 1）。 */
  function loadSnapshot() {
    if (isLocal('data')) {
      var uid = state.user ? state.user.id : 0;
      return Promise.all([
        local.loadData('private', uid).then(function (d) { mirror.private = d; }),
        local.loadData('shared', 0).then(function (d) { mirror.shared = d; })
      ]).catch(function () { /* 预览数据读不出来按空处理，不挡住渲染 */ });
    }
    return request('GET', '/api/snapshot').then(applySnapshot).catch(function (err) {
      // 拉不到快照仍然要让产物渲染出来 —— 空白页比"功能用不了"糟得多。
      reportError(err);
    });
  }

  /** 把快照填进镜像，被截断的集合接着翻页补齐。启动和解锁两处共用。 */
  function applySnapshot(snap) {
    mirror.private = normalizeSnapshot(snap.private);
    mirror.shared = normalizeSnapshot(snap.shared);
    var cut = (snap && snap.truncated) || {};
    return Promise.all(['private', 'shared'].map(function (scope) {
      return Promise.all((cut[scope] || []).map(function (coll) {
        return loadRest(scope, coll, snap[scope] && snap[scope][coll]);
      }));
    }));
  }

  /*
   * 快照被截断的集合，在 ready 之前把剩下的拉完。
   *
   * 快照每个集合只带前 500 条（契约 §5 第 3 条）。原设想是超出的部分由产物自己
   * 调 listPage 翻页，但模型生成的代码只会用同步的 list() —— 于是第 501 条起在
   * 产物里静默消失：服务端数据完好，界面上就是没有，也没有任何提示。
   * （导出走的是后端全量那条，不受这个限制，见 exportCSV。）
   *
   * 补在 ready 之前而不是之后：产物首屏在 aps.ready 里渲染一次就不再看了，
   * 之后才补进来的数据它根本不知道要重画。
   *
   * 上限 REST_PAGES 页（每页 200）。超出就停下并明说 —— 那种规模的数据塞进
   * 内存镜像本来就不合适，静默截在某处是最坏的结果，等着首屏转几十秒次之。
   * 老后端不回 truncated 字段时什么都不做，行为与以前一致。
   */
  var REST_PAGE_SIZE = 200;
  var REST_PAGES = 25;

  function loadRest(scope, coll, firstPage) {
    var target = mirror[scope];
    var cursor = firstPage && firstPage.length ? firstPage[firstPage.length - 1].key : '';
    if (!cursor) return Promise.resolve();
    var pages = 0;
    function next() {
      // 中途登录 / 登出换了镜像：这一轮拉的是上一个身份的数据，不能往新镜像里写
      if (mirror[scope] !== target) return Promise.resolve();
      if (pages >= REST_PAGES) {
        // 与"拉失败"分开说：这一种刷新也没用，用户要知道是量的问题
        reportError(ApsError('data_incomplete', '这里的数据超过了 ' +
          (500 + REST_PAGES * REST_PAGE_SIZE) + ' 条，只显示了前面这部分'));
        return Promise.resolve();
      }
      pages++;
      return request('GET', dataPath(scope, coll) + '?limit=' + REST_PAGE_SIZE +
        '&cursor=' + encodeURIComponent(cursor)).then(function (res) {
        if (mirror[scope] !== target) return;
        var b = target[coll] || (target[coll] = {});
        (res.items || []).forEach(function (it) {
          b[it.key] = { value: safeParse(it.value), version: it.version };
        });
        if (!res.nextCursor) return;
        cursor = res.nextCursor;
        return next();
      });
    }
    return next().catch(function () {
      // 拉不全也要让产物渲染 —— 但必须明说，不然又回到了静默丢数据
      reportError(ApsError('data_incomplete', ERROR_TEXT.data_incomplete));
    });
  }

  function normalizeSnapshot(part) {
    var out = {};
    Object.keys(part || {}).forEach(function (coll) {
      out[coll] = {};
      (part[coll] || []).forEach(function (r) {
        out[coll][r.key] = { value: safeParse(r.value), version: r.version };
      });
    });
    return out;
  }

  /*
   * 这一项能力走本地还是走云端。
   *
   * 「能力开关」只决定这个：开着走云端（数据存服务器、多人共享），关着走本地
   * （只在这台设备上）。**关着不等于不存在** —— 产物的代码在制作时就是照着
   * aps.* 写的，开关一改就要改代码的话，发布环节就又得有人去动产物
   * （2026-10-09 现网 4301：员工发布时手改产物，改坏的页面上了线）。
   * 现在开关只是 data-caps 这一个参数，发布时由平台改，产物一个字节都不动。
   *
   * 预览态一律走本地（预览没有后端），开着的能力在本地模拟云端的样子。
   */
  function isLocal(cap) {
    return MODE === 'preview' || !state.caps[cap];
  }

  /** 这一项能力没开时（AI、通知这类本地做不了的）统一的回答。 */
  function capabilityOff() {
    return Promise.reject(ApsError('capability_disabled', ERROR_TEXT.capability_disabled, 403));
  }

  function loadLocalUser() {
    return local.loadSession().then(function (u) {
      if (u) state.user = u;
    }).catch(function () { /* 本地数据打不开时按未登录处理 */ });
  }

  function loadRemoteUser() {
    if (!token()) return Promise.resolve();
    return request('GET', '/api/auth/me').then(function (data) {
      state.user = data.user || null;
    }).catch(function () {
      // 会话过期：清掉本地 token，按未登录继续，不要在这里报错打扰用户。
      setToken('');
    });
  }

  function boot() {
    // 能力清单由注入方给定：预览态，以及平台发布出去的页面（发布时锁定的那一份）。
    // 不再先问一次 /api/meta —— 少一个网络往返，也就少一处预览与线上的时序差别。
    if (MODE === 'preview' || HAS_PRESET_CAPS) {
      state.caps = parseCaps(PRESET_CAPS.split(',').map(function (s) { return s.trim(); }).filter(Boolean));
      return isLocal('auth') ? loadLocalUser() : loadRemoteUser();
    }
    // 能自己找云端的安装包（H22）：先找到后端、顺带拿到开关；找不到（还没有后台、平台也够不着）
    // 照常以本机方式打开，不当成错误报出来 —— 那是可以预期的情况，不是故障。
    if (APP_KEY && PLATFORM_BASE) {
      return locateBackend().then(function (meta) {
        if (!meta) return loadLocalUser();
        state.caps = parseCaps(meta.capabilities);
        return isLocal('auth') ? loadLocalUser() : loadRemoteUser();
      });
    }
    // 老产物（标签上没有 data-caps）：照旧问后端。
    return request('GET', '/api/meta').then(function (meta) {
      state.caps = parseCaps(meta.capabilities);
      return isLocal('auth') ? loadLocalUser() : loadRemoteUser();
    }).catch(function (err) {
      // 后端不可达时 SDK 仍要 ready —— 否则产物的首屏渲染永远不执行，
      // 用户看到的是一片空白，比"功能用不了"糟得多。
      reportError(err);
      return loadLocalUser();
    });
  }

  var aps = {
    version: '1.0.0',
    mode: MODE,
    ready: function (fn) {
      if (typeof fn !== 'function') return;
      if (state.ready) { fn(); return; }
      readyQueue.push(fn);
    },
    onError: function (fn) {
      if (typeof fn === 'function') errorHandlers.push(fn);
    },
    /** 走云端的能力名单。关着的能力也能用（走本地），见 isLocal。 */
    capabilities: function () { return Object.keys(state.caps); },
    /*
     * 把**存下来的**文件地址解析成这个出口取得到的地址。
     *
     *   aps.fileURL(存着的那个值) → 可以直接进 <img src> 的地址
     *
     * 产物要存 `upload()` 回的 `path`（相对路径），显示时过一遍它。
     * 这样同一份数据在网页、APK、Windows、iOS 四种装法下都成立 ——
     * 数据里不含任何一个出口专属的地址，应用整包搬走、换域名部署也照样对。
     *
     * **为什么挂在顶层，而不是 aps.storage.url。** 地址解析本来就不是一项能力，
     * 是纯粹的地址换算：挂在 storage 下的话，没开存储的产品调到的是 undefined，
     * 而为此让 aps.storage 在没开存储时也存在，又会让「这个命名空间在 =
     * 这项能力开了」这条判断失效（契约约束 2）。
     * （它当初挂顶层还有一层原因是 AI 生图也回文件地址；生图已经下掉，
     * 但已发布的产物里调的就是 aps.fileURL，接口不动。）
     *
     * 已经是绝对地址、data:、blob: 的原样返回（老数据里会有绝对地址），
     * 空值也原样返回 —— 拼成 API_BASE 本身会变成一张指向后端首页的裂图。
     */
    fileURL: function (pathOrURL) { return resolveFileURL(pathOrURL); }
  };

  // 注入方给定的能力清单当场就解析好（预览态、没有后端的线上页面）。
  // 其余情况（带后端的线上页面）由 boot 问 /api/meta 拿到之前，一律按「全走本地」处理。
  if (MODE === 'preview' || HAS_PRESET_CAPS) {
    state.caps = parseCaps(PRESET_CAPS.split(',').map(function (s) { return s.trim(); }).filter(Boolean));
  }

  // 全部能力都挂上，而且**在 SDK 加载时同步挂**（2026-10-10 起）。
  //
  // 开关只决定走本地还是走云端（见 isLocal），不再决定命名空间在不在，所以不用等能力清单。
  // 原先挂载放在 boot 之后：预览里 boot 只是几个微任务，产物脚本执行前就挂好了；
  // 线上要等 /api/meta 回来 —— 产物在 aps.ready 外面写一句 aps.auth.onChange(...)，
  // 预览里好好的，一发布就是 Cannot read properties of undefined。现在两边一样：
  // 命名空间当场就在，数据在 ready 之前读到的都是空（两边也一样）。
  // 契约原约束 2「未开通的命名空间不存在」2026-10-10 起废止。
  (function mountNamespaces() {
    aps.auth = api;

    {
      aps.db = makeStore('private');
      aps.shared = makeStore('shared');
      aps.forms = {
        submit: function (formId, payload) {
          if (isLocal('data')) {
            // 预览态也要真的存下来：产物主人要能在自己的管理台里看到
            // 自己刚填的测试数据，否则"表单收集"这项能力在预览里验不了。
            return local.saveData('inbox', 0, formId, String(Date.now()), payload)
              .then(function () { return { id: 'preview' }; });
          }
          return request('POST', '/api/forms/' + encodeURIComponent(formId), payload);
        }
      };
    }

    {
      /*
       * 文件与图片上传。
       *
       * 与别的能力不同的两点：
       *
       *   1. **只有 upload，没有 delete**。给了删除接口，拿到链接的人就能删
       *      别人的图 —— 而链接是公开的（<img src> 带不了鉴权头）。
       *   2. 返回的 url **直接放进 <img src> 就能用** —— 但那不是白来的：
       *      后端回的是相对路径 /api/files/xxx，SDK 在这里按 API_BASE 把它
       *      解析成当前出口下真正取得到的地址。网页出口同源，原样；三条 App
       *      出口里产物在包内、后端在别处，不拼就是一张裂图。
       *      2026-09-24 之前漏了这一步，见 resolveFileURL 的说明。
       */
      aps.storage = {
        upload: function (file) {
          if (!file) return Promise.reject(ApsError('bad_request', '没有选择文件'));
          if (isLocal('storage')) return local.saveFile(file).then(withResolvedURL);
          var fd = new FormData();
          fd.append('file', file);
          return uploadForm('/api/files', fd).then(withResolvedURL);
        }
      };
    }

    {
      /*
       * AI 文本对话。
       *
       *   aps.ai.chat(messages, opts) → Promise<{ text }>
       *   messages = [{ role: 'user' | 'assistant' | 'system', content: '…' }]
       *
       * 只有对话。生图、读文件提取字段都不提供（以后有需要再作为新能力补）。
       *
       * 四件事与别的能力不同：
       *
       *   1. **开箱即用，产物里不出现密钥**（契约约束 3）。这里只发 messages，
       *      应用后端转给平台，平台认应用、按积分记在做产品的人名下。店主不用
       *      在管理台填任何 AI 设置。
       *   2. **平台自动带上产品信息**。产品名、定位、目标用户、场景、模块由平台
       *      在服务端作为系统提示加上，产物不用、也不该自己拼一大段角色设定；
       *      要让 AI 知道店名、营业时间、价目这类运行时数据时，在 messages 最前面
       *      放一条简短的 system 消息即可。
       *   3. **失败必须分得清**。积分用完 / 超时 / 上游出错各是一个错误码，
       *      ERROR_TEXT 里各有一句人话 —— 因为该动手的人不一样（第一条找店主，
       *      后两条自己再试）。
       *   4. **第一版没有流式**。整段回答一次性回来，所以产物那边必须有一个
       *      "正在思考"的状态，否则点完按钮到出结果的这几秒钟像是死机。
       */
      aps.ai = {
        chat: function (messages, opts) {
          opts = opts || {};
          // 允许直接传一个字符串：模型生成的代码里常见这么写，
          // 而这是个一眼看得出意图的用法，拒绝它只是为难人。
          if (typeof messages === 'string') {
            messages = [{ role: 'user', content: messages }];
          }
          if (!messages || !messages.length) {
            return Promise.reject(ApsError('bad_request', '没有要问的内容', 400));
          }
          messages = normalizeChatRoles(messages);
          var body = { messages: messages };
          if (opts.model) body.model = opts.model;
          if (typeof opts.temperature === 'number') body.temperature = opts.temperature;
          if (opts.maxTokens) body.max_tokens = opts.maxTokens;

          // AI 本地做不了：没开就明说，不拿示例回答冒充。预览里开着时才给示例回答。
          if (!state.caps.ai) return capabilityOff();
          if (MODE === 'preview') return local.aiChat(messages);
          return request('POST', '/api/ai/chat', body);
        }
      };
    }

    {
      /*
       * 消息通知与定时提醒。
       *
       *   aps.notify.send({ title, body })            → Promise<{ ok }>
       *   aps.notify.schedule({ at, repeat, title, body }) → Promise<{ id }>
       *   aps.notify.scheduled()                      → Promise<[…]>   ← 增补
       *   aps.notify.cancel(id)                       → Promise<{ ok }> ← 增补
       *
       * 后两条是**对冻结契约（方案 3.2）的增补**：3.2 里只有 send 与
       * schedule，但排了却看不见、取消不掉的提醒是不可用的 —— 管理台要能
       * 列出来、能停掉一条排错时间的每日提醒，否则管理员除了把整个应用下线
       * 之外没有别的办法。send / schedule 的形状一个字没动。
       *
       * 三件事与别的能力不同：
       *
       *   1. **发给谁不由产物决定**。收件人是管理员在产物自己的管理台里
       *      配的（notify.defaultTo）。产物传 to 会被服务端拒掉（除非当前
       *      登录的是管理员）—— 不这么做的话，任何拿到产物链接的人都能借
       *      这个应用往外发信。
       *   2. **不是秒级准时**。服务端每 15 秒检查一次，到点后最多晚十几秒，
       *      不要拿它当闹钟或打卡计时。
       *   3. **邮件可能进垃圾箱**。第一次用的时候要提醒管理员去垃圾邮件里
       *      找一下、把发件地址加白。
       */
      aps.notify = {
        send: function (msg) {
          msg = msg || {};
          // 允许直接传一个字符串当标题：模型很爱这么写，而意图一望可知。
          if (typeof msg === 'string') msg = { title: msg };
          if (!msg.title || !String(msg.title).trim()) {
            return Promise.reject(ApsError('bad_request', '通知要有标题', 400));
          }
          // 通知要靠后端发信、到点发提醒，本地做不了：没开就明说。
          if (!state.caps.notify) return capabilityOff();
          if (MODE === 'preview') return local.notifySend(msg.title, msg.body);
          var body = { title: String(msg.title), body: String(msg.body == null ? '' : msg.body) };
          if (msg.to) body.to = String(msg.to);
          return request('POST', '/api/notify/send', body);
        },

        /**
         * 排一条定时提醒。
         *
         *   at     **毫秒**时间戳（Date.now() 那个口径）。秒会被服务端拒掉 ——
         *          那是这条接口最常见的写错，而且不拒的话是静默的。
         *   repeat 'daily' / 'weekly' / 不填（只提醒一次）。没有 cron。
         */
        schedule: function (item) {
          item = item || {};
          if (!item.title || !String(item.title).trim()) {
            return Promise.reject(ApsError('bad_request', '提醒要有标题', 400));
          }
          var at = item.at;
          if (at instanceof Date) at = at.getTime();
          if (!at || typeof at !== 'number') {
            return Promise.reject(ApsError(
              'bad_request', '提醒时间要给一个毫秒时间戳，比如 Date.now() + 3600000', 400));
          }
          var payload = {
            at: at,
            repeat: item.repeat || '',
            title: String(item.title),
            body: String(item.body == null ? '' : item.body)
          };
          if (item.to) payload.to = String(item.to);
          // 通知要靠后端发信、到点发提醒，本地做不了：没开就明说。
          if (!state.caps.notify) return capabilityOff();
          if (MODE === 'preview') return local.notifySchedule(payload);
          return request('POST', '/api/notify/schedule', payload);
        },

        /** 已经排下的提醒（不含已取消的）。发失败的也在里面，带 last_error。 */
        scheduled: function () {
          // 通知要靠后端发信、到点发提醒，本地做不了：没开就明说。
          if (!state.caps.notify) return capabilityOff();
          if (MODE === 'preview') return local.notifyScheduled();
          return request('GET', '/api/notify/scheduled').then(function (res) {
            return (res && res.items) || [];
          });
        },

        cancel: function (id) {
          if (!id) return Promise.reject(ApsError('bad_request', '没有说要取消哪一条', 400));
          // 通知要靠后端发信、到点发提醒，本地做不了：没开就明说。
          if (!state.caps.notify) return capabilityOff();
          if (MODE === 'preview') return local.notifyCancel(id);
          return request('POST', '/api/notify/cancel', { id: id });
        }
      };
    }

    {
      /*
       * 地图跳转导航。
       *
       *   aps.maps.navigate({ name, lat, lng }, opts) → Promise<{ url, opened, provider }>
       *   aps.maps.navigateURL({ name, lat, lng }, opts) → 字符串（同步）
       *
       *   opts = { provider: 'amap' | 'baidu',      默认高德
       *            mode: 'car' | 'walk' | 'bus' | 'ride',   默认开车
       *            coordType: 'gcj02' | 'wgs84' | 'bd09' }  默认 gcj02
       *
       * 三件事与别的能力不同：
       *
       *   1. **这一项没有后端**，预览态与线上态的行为一样。它只是拼一个
       *      链接再跳过去 —— 跳转不需要 key、不需要配额（方案五）。
       *   2. **产品里看不到地图**。做的是"跳出去"，不是"嵌进来"：
       *      内嵌地图、在地图上选点、路径规划都不做。界面上那个按钮
       *      要写成「导航过去」而不是「查看地图」。
       *   3. **坐标默认按高德的口径（GCJ-02）**。浏览器定位拿到的是
       *      WGS-84，要传 `{ coordType: 'wgs84' }`，不然会差出几百米。
       *      完整的理由见上面「地图跳转导航」那一段。
       *
       * navigate 返回的是一个**已经 resolve 的** Promise：跳转必须在用户
       * 那次点击的同一拍里发出去（浏览器只在用户手势里放行新窗口），
       * 所以 window.open 是同步调的，Promise 只是为了让它与别的能力
       * 长得一样、能统一 await。
       */
      aps.maps = {
        navigateURL: function (dest, opts) {
          var d = normalizeDest(dest);
          if (!d.name && !(typeof d.lat === 'number' && typeof d.lng === 'number')) return '';
          return buildMapURL(d, opts);
        },

        navigate: function (dest, opts) {
          var d = normalizeDest(dest);
          if (!d.name && !(typeof d.lat === 'number' && typeof d.lng === 'number')) {
            return Promise.reject(ApsError('bad_request',
              '没有说要去哪儿（给一个地点名字，或者一对经纬度）', 400));
          }
          var url = buildMapURL(d, opts);
          var opened = openExternal(url);
          if (!opened) {
            // **不能点了没反应。** 新窗口被拦下来的场合有：浏览器的弹窗拦截、
            // 微信/QQ 内置浏览器的限制。都不是产物的错，也都不该悄无声息。
            // （预览 iframe 给了 allow-popups 与 allow-popups-to-escape-sandbox，
            // 开出去的地图页面不继承沙箱 —— 见平台 utils/iframeSandbox.js。）
            toast('地图没能打开 —— 浏览器把新窗口拦下来了。' +
              (MODE === 'preview'
                ? '预览里常常这样（预览窗口不允许弹出新页面），产品发布之后就正常了。'
                : '请在地址栏右侧允许本站打开新窗口，或者长按下面这个地址自己打开。') +
              '\n' + url);
          }
          return Promise.resolve({
            url: url,
            opened: opened,
            provider: (opts && String(opts.provider).toLowerCase() === 'baidu') ? 'baidu' : 'amap'
          });
        }
      };
    }

    {
      // 管理台专用。平台不提供任何页面，这些是产物管理台的数据来源。
      // 能力关着时走本地（与预览同一套实现），开着走云端 —— 见 isLocal。
      //
      // 每一项都要有预览实现。少一项的表现不是"这块功能灰着"，而是产物在
      // 预览里打一个平台上不存在的接口，拿 404 抛 ApsError —— 用户看到的是
      // 管理台整块报错，而那常常正是他做这个产品的目的。
      aps.admin = {
        users: {
          list: function (opts) {
            opts = opts || {};
            if (isLocal('auth')) {
              return local.listUsers().then(function (items) {
                return { items: items, nextCursor: null };
              });
            }
            return request('GET', '/api/admin/users?limit=' + (opts.limit || 50) +
              (opts.cursor ? '&cursor=' + opts.cursor : ''));
          },
          setRole: function (userId, role) {
            if (isLocal('auth')) return local.updateUser(userId, { role: role });
            return request('POST', '/api/admin/users/role', { user_id: userId, role: role });
          },
          resetPassword: function (userId) {
            if (isLocal('auth')) {
              // 与线上同样的返回形状：一次性新密码，由管理员转交
              var pw = 'preview-' + Math.random().toString(36).slice(2, 8);
              return local.updateUser(userId, { password: pw }).then(function () {
                return { password: pw };
              });
            }
            return request('POST', '/api/admin/users/reset-password', { user_id: userId });
          }
        },
        inbox: {
          list: function (formId, opts) {
            opts = opts || {};
            if (isLocal('data')) {
              // 提交存在本地（见 aps.forms.submit）。这一支原先没有，预览里一调就打到
              // 平台上一个不存在的接口，管理台整块报错。
              return local.loadData('inbox', 0).then(function (data) {
                var b = (data && data[formId]) || {};
                return {
                  items: Object.keys(b).sort().map(function (k) { return { key: k, value: b[k].value }; }),
                  nextCursor: null
                };
              });
            }
            return request('GET', dataPath('inbox', formId) + '?limit=' + (opts.limit || 50) +
              (opts.cursor ? '&cursor=' + encodeURIComponent(opts.cursor) : ''))
              .then(function (res) {
                return {
                  items: (res.items || []).map(function (it) {
                    return { key: it.key, value: safeParse(it.value) };
                  }),
                  nextCursor: res.nextCursor || null
                };
              });
          },
          /**
           * 导出这个表单收到的全部提交。
           *
           * 线上态走后端那条（翻页读全量）。这里原先是 `list(limit:200)`
           * 之后前端拼 —— 也就是说**第 201 条提交起就不在导出的文件里**，
           * 而管理员只会看到一份下载成功、打得开的表格。一个收了 500 份
           * 报名的活动，导出来只有 200 份，没有任何提示。
           * 与 aps.db.exportCSV 是同一个毛病，一起修掉。
           */
          exportCSV: function (formId) {
            if (!isLocal('data')) {
              return downloadServerCSV(dataPath('inbox', formId) + '/export.csv', formId);
            }
            // 预览态：提交都存在本地（见 aps.forms.submit），从那儿取。
            return local.loadData('inbox', 0).then(function (data) {
              var b = (data && data[formId]) || {};
              var rows = Object.keys(b).sort().map(function (k) {
                return { key: k, value: b[k].value };
              });
              downloadCSV(formId, rows);
              return { ok: true, rows: rows.length, preview: true };
            });
          }
        },
        metrics: function () {
          if (isLocal('data')) {
            // 预览态没有真实访问量。给零而不是编一组好看的数字 ——
            // 编出来的数管理台会照着画图表，用户会以为产品已经有人在用了。
            return local.listUsers().then(function (users) {
              return { preview: true, users: users.length, requests: 0, paths: [] };
            });
          }
          return request('GET', '/api/admin/metrics');
        },
        backups: {
          list: function () {
            // 预览态的数据在浏览器里，没有可备份的库。回空列表而不是报错：
            // 管理台会照常渲染出"还没有备份"，那是它本来就该有的空状态。
            if (isLocal('data')) return Promise.resolve({ items: [], preview: true });
            return request('GET', '/api/admin/backups');
          },
          create: function () {
            if (isLocal('data')) {
              return Promise.reject(ApsError(
                'not_supported', '备份要等产品发布上线之后才有 —— 现在的数据还在你自己的浏览器里', 400));
            }
            return request('POST', '/api/admin/backups');
          }
        }
      };
      aps.settings = {
        /**
         * 读全部设置 → { settings: { 'ai.key': '****1234', … }, has_password, encrypted }
         *
         * ⚠️ 外层那个 settings 不能省。这里曾经在预览态直接回一个扁平对象，
         * 而线上回的是带外层的那一个 —— 于是产物在预览里 `all['ai.key']`
         * 取得到值，一发布就永远是 undefined：管理台的设置页看上去一项都
         * 没配过，管理员填完保存、刷新，又回到"没配过"。整个 AI 密钥的
         * 录入流程就卡死在这里，而页面不报任何错。
         *
         * 预览态跟着线上走（而不是反过来）：线上那个形状已经发出去了，
         * 而且外层那两个字段（有没有设访问密码、密钥有没有加密）是管理台
         * 真要显示的东西。
         */
        all: function () {
          if (isLocal('data')) {
            return local.loadSettings().then(function (all) {
              var out = {};
              Object.keys(all).forEach(function (k) {
                // 密钥类只回掩码 —— 与线上同一条规则。不这么做的话，模型会
                // 按"能读回原值"去写管理台（比如把它填回输入框），到了线上
                // 拿到的是 ****1234，一保存就把真 key 覆盖成了四个星号。
                out[k] = maskSecret(k, all[k]);
              });
              return {
                settings: out,
                has_password: !!all['access.password'],
                // 预览的数据在使用者自己的浏览器里，谈不上加密存储。
                encrypted: false
              };
            });
          }
          return request('GET', '/api/admin/settings');
        },
        set: function (key, value) {
          if (isLocal('data')) {
            return local.setSetting(key, value).then(function () { return { ok: true }; });
          }
          return request('POST', '/api/admin/settings', { key: key, value: value });
        }
      };
      /*
       * 应用设了密码保护时，产物调它把密码交给 SDK。
       *
       *   aps.unlock(密码) → Promise<{ ok: true }>   密码对
       *                    → reject(ApsError)        密码不对（code: password_required）
       *
       * ⚠️ **这里不能复用 loadSnapshot()。** 那个函数是给启动那一次用的，
       * 它刻意把失败吞掉（`.catch(reportError)`）—— 理由是拉不到快照也要让产物
       * 渲染出来，空白页比"功能用不了"糟得多。
       *
       * 但 unlock 是另一回事：用户**刚刚在输入框里敲了一串密码**，对错必须回给
       * 产物，它才能提示「密码不对，再试一次」。2026-09-28 真机上量到的：
       * 敲错密码 unlock 照样 resolve，产物无从判断，于是密码框那里什么反应都没有 ——
       * 用户以为自己敲对了，页面却一直是空的。
       *
       * 密码不对时把上一个值还回去：留着一个错的密码，之后每一次请求都会带着它，
       * 于是"解锁失败"会变成"整个应用都坏了"。
       */
      aps.unlock = function (password) {
        // 本地模式没有访问网关，也就没有密码可校验。
        if (isLocal('data')) return Promise.resolve({ ok: true });
        var prev = appPassword;
        appPassword = password || '';
        return request('GET', '/api/snapshot').then(function (snap) {
          // 与启动同一条路：被截断的集合也要补齐，否则解锁之后又只剩前 500 条
          return applySnapshot(snap);
        }).then(function () {
          // 数据刚换过一整批，注册了 onChange 的产物要重新渲染一次。
          notifyChange();
          return { ok: true };
        }, function (err) {
          appPassword = prev;
          throw err;
        });
      };
    }
  })();

  boot().then(function () {
    return loadSnapshot();
  }).then(function () {
    // 预览态：页面一打开就把还没发的提醒重新排上（含补弹错过的那些）。
    // 线上态不需要 —— 那边到点是后端在扫。不跟着挂载同步跑：SDK 在 <head> 里加载，
    // 那一刻还没有 body，补弹的提示无处可放。
    if (MODE === 'preview' && state.caps.notify) localNotify.armAll();

    // 兜底网：已发布应用的数据里存的是相对路径，改不了它们的数据。
    // 不按能力挂 —— 以前生图也回文件地址、且不要求开存储，那批数据还在；
    // 函数内部按 API_BASE 自守，网页出口（同源）不会装任何东西。
    installBrokenImageRetry();

    // ready 要等**数据和页面都就绪**。
    //
    // SDK 在 <head> 里加载，快照理论上可能先于页面解析完回来。原先这时直接执行回调，
    // 产物首屏里的 getElementById 拿到 null。发布时员工把产物的
    // `document.addEventListener('DOMContentLoaded', function () {` 换成
    // `aps.ready(function () {` 就够了（结尾的 `});` 不用动）—— 前提是 ready 自己等 DOM。
    // 2026-10-09 现网事务 #23516：员工按"把首屏包进 aps.ready"去改，
    // 结尾的括号没配上，整个 app.html 改坏了。
    whenDomReady(function () {
      state.ready = true;
      for (var i = 0; i < readyQueue.length; i++) {
        // 照常提示、继续执行其余回调；再把原错误异步抛给页面（保留原调用栈），
        // 工作台的「修复运行错误」与制作前的运行检查才看得见首屏崩溃（STD-WEB-GAME-QUALITY-1125）。
        try { readyQueue[i](); } catch (e) { reportError(ApsError('server_error', e.message)); setTimeout(function () { throw e; }); }
      }
      readyQueue.length = 0;
    });
  });

  function whenDomReady(fn) {
    var doc = global.document;
    if (!doc || doc.readyState !== 'loading' || typeof doc.addEventListener !== 'function') {
      fn();
      return;
    }
    doc.addEventListener('DOMContentLoaded', function onReady() {
      doc.removeEventListener && doc.removeEventListener('DOMContentLoaded', onReady);
      fn();
    });
  }

  global.aps = aps;
})(typeof window !== 'undefined' ? window : this);
