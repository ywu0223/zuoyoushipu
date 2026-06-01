# Android WebView APK

这是五线谱识别练习网站的原生 WebView APK 工程。

## 工程入口

用 Android Studio 打开本目录：

```text
F:\Software\music\android
```

主 Activity：

```text
app/src/main/java/com/stafftrainer/app/MainActivity.java
```

网页资源目录：

```text
app/src/main/assets/www
```

WebView 会加载：

```text
file:///android_asset/www/index.html
```

## 更新网页资源

如果修改了项目根目录的网页文件：

- `index.html`
- `styles.css`
- `app.js`

需要在项目根目录运行：

```powershell
.\sync-web-assets.ps1
```

脚本会把网页同步到 Android assets 目录。

## 构建 APK

在 Android Studio 中：

1. 打开 `F:\Software\music\android`
2. 等待 Gradle Sync 完成
3. 选择菜单 `Build > Build Bundle(s) / APK(s) > Build APK(s)`
4. 构建完成后，Android Studio 会提示 APK 输出位置

## 说明

当前 APK 不需要联网，网页文件全部内置在应用中。

声音由 WebView 中的 Web Audio API 播放。第一次播放发生在用户答对后，属于用户交互后的音频播放。
