# 아산 AX 마라톤 — 웹 버전 (Vercel · GitHub Pages 배포)

충남 아산의 실제 도로(온양온천역 → 은행나무길 → 현충사 → 탕정 → 배방 → 외암민속마을)를 달리는 3D 러닝 게임 **「아산 AX 마라톤」**의 웹 배포 저장소입니다.

| 구분 | 주소 |
|---|---|
| Vercel 프로덕션 (메인) | https://asan-ax-marathon.vercel.app/ |
| GitHub Pages (백업) | https://cmj6517.github.io/asan-ax-marathon/ |
| GitHub 저장소 | https://github.com/cmj6517/asan-ax-marathon |

## 저장소 구성

원본 배포 파일 `asan-ax-marathon-app.zip`(Capacitor 프로젝트, 588개 항목)에서 웹 루트인 `www/`의 내용을 **저장소 루트로 평탄화**했습니다. GitHub Pages(`main`/root)와 Vercel 루트가 같은 파일을 그대로 서빙합니다.

```
/                           ← 웹 배포 루트 (= 원본 www/ 내용 그대로)
  index.html, game.css, game.js, course.js, models.js, nature.js, people.js, net.js, audio.js
  firebase-config.js       ← Firebase 설정 (현재 전부 빈 값)
  lib/three.min.js, lib/firebase.js, lib/fonts/*.woff2, lib/fonts/fonts.css
  people.json (6.4MB), *.jpg, *.png, *.mp3
  .nojekyll                ← GitHub Pages Jekyll 비활성
  vercel.json              ← cleanUrls:false(확장자 그대로 서빙) + 보안 헤더
  .vercelignore            ← capacitor-app/을 Vercel 업로드에서 제외
  THIRD_PARTY_NOTICES.txt
  capacitor-app/           ← 원본 Capacitor 프로젝트 그대로 보존(안드로이드·아이폰 앱 빌드용, www 포함)
```

- **게임 로직·디자인·오디오·3D 에셋·`www/` 파일 내용은 한 글자도 바꾸지 않았습니다.** 배포 경로를 위한 변경은 위 추가 파일(`.nojekyll`, `vercel.json`, `.vercelignore`, `.gitignore`, 이 `README.md`)과 `www/` → 루트 평탄화, 그리고 원본을 `capacitor-app/` 아래로 옮긴 것뿐입니다.
- `capacitor-app/`의 `.github/workflows/android.yml`(푸시 시 APK 빌드)은 원본 그대로 두었습니다. 저장소 루트의 `.github/`가 아니므로 자동 실행되지 않습니다. 휴대폰 앱을 빌드할 때는 `capacitor-app/README.md`를 참고하세요.
- 웹 수정은 **저장소 루트의 파일**을 고친 뒤 `main`에 푸시하면 Vercel과 GitHub Pages 양쪽에 자동 반영됩니다. (`capacitor-app/www/`는 원본 사본입니다.)

## Firebase 설정 상태

- `firebase-config.js`의 모든 값(`apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId`, `googleWebClientId`, `googleIosClientId`)이 **빈 문자열**입니다. 비밀 값은 없습니다.
- 빈 값이면 `net.js`가 Firebase를 초기화하지 않고, 화면에는 「온라인 서버가 아직 연결되지 않은 버전입니다. 혼자 달리기는 그대로 즐길 수 있습니다」가 표시됩니다. **혼자 달리기·코스·3D 렌더링·오디오는 설정 없이 정상 동작**합니다. 함께 달리기와 공동 순위표만 꺼진 상태입니다.
- 나중에 Firebase를 연결하면, Firebase Console → Authentication → 승인된 도메인에 `asan-ax-marathon.vercel.app`, `cmj6517.github.io`를 추가해야 Google 로그인이 됩니다. `firebase-config.js`는 공개되어도 되는 값이며 보안은 Realtime Database 규칙이 맡습니다(원본 README 참고).
- Google 로그인 팝업을 쓰므로, CORS로 막히는 것이 아니라 승인 도메인·OAuth 설정이 원인입니다.

## 로컬 실행

`file://`로는 `fetch('people.json')`이 막히므로 정적 서버로 열어 주세요.

```bash
cd projects/asan-ax-marathon
python3 -m http.server 8791
# http://127.0.0.1:8791/
```

## 원본 앱(안드로이드·iOS) 빌드

`capacitor-app/` 폴더의 `README.md`를 그대로 따르면 됩니다. `appId`는 `kr.asan.axmarathon`, `webDir`는 `www`입니다.
