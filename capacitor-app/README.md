# 아산 AX 마라톤 휴대폰 앱

앱 파일(APK)은 아래 두 방법 가운데 하나로 만듭니다. 혼자 달리기는 설정 없이 됩니다.

## 방법 1. GitHub에서 자동으로 만들기 (프로그램 설치 필요 없음)
1. GitHub에서 비공개 저장소를 만들고 이 폴더의 내용을 모두 올립니다. 숨김 폴더 `.github`도 함께 올려야 합니다.
2. Actions 탭에서 `android`를 실행합니다.
3. 끝나면 실행 결과 아래 Artifacts에서 `asan-ax-marathon-apk`를 받습니다.
4. 압축을 풀어 나온 `app-debug.apk`를 안드로이드 폰에 옮겨 설치합니다. 이 파일은 시험용이며 스토어에는 올릴 수 없습니다.

## 방법 2. 내 컴퓨터에서 만들기
1. Node.js 22와 Android Studio(아이폰은 맥과 Xcode)를 설치합니다.
2. 이 폴더에서 `npm install`, `npx cap sync`를 실행합니다.
3. `npx cap open android` 또는 `npx cap open ios`로 열어 실행합니다.

## 구글 로그인과 함께 달리기 켜기
1. 스팀 출시 안내서 1단계대로 Firebase를 만들고, 값을 `www/firebase-config.js`에 넣습니다.
2. 같은 Google Cloud 프로젝트에서 OAuth 클라이언트를 만듭니다.
   - 웹 애플리케이션: 나온 ID를 `googleWebClientId`에 넣습니다.
   - Android: 패키지 이름 `kr.asan.axmarathon`과 앱 서명 인증서의 SHA-1을 등록합니다. 서명이 바뀌면 다시 등록해야 합니다.
   - iOS: 나온 ID를 `googleIosClientId`에 넣고, `ios/App/App/Info.plist`의 `REPLACE-ME` 줄을 거꾸로 쓴 ID로 바꿉니다.
3. `npx cap sync` 뒤 다시 만듭니다.
GitHub 자동 빌드는 매번 다른 시험용 서명을 쓰므로 구글 로그인 시험에는 방법 2가 맞습니다.

## 스토어에 올리기 전에
- 앱 식별자 `kr.asan.axmarathon`은 출시 뒤 바꿀 수 없습니다. 먼저 정하세요.
- 구글 플레이에는 서명한 AAB 파일이 필요합니다. Android Studio의 Generate Signed App Bundle로 만들고, 서명 키를 잃어버리지 않게 보관하세요.
- 애플은 구글 로그인을 쓰는 앱에 개인정보를 덜 받는 다른 로그인도 요구합니다. 아직 넣지 않았으므로 아이폰 출시 전에 Apple 로그인을 추가해야 합니다.
- 개인정보처리방침과 국내 등급분류를 확인하세요.
