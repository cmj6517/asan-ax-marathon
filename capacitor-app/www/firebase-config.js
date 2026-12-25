// Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹) 에서 받은 값을 넣으면 구글 로그인과 실시간 접속이 켜집니다.
// 비워 두면 '혼자 달리기'만 되는 상태로 정상 작동합니다. (이 값들은 공개되어도 되는 값입니다. 보안은 규칙 파일이 맡습니다)
window.FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  databaseURL: '',
  projectId: '',
  appId: '',
  googleWebClientId: '', // 휴대폰 앱의 구글 로그인용: '웹 애플리케이션' 종류의 OAuth 클라이언트 ID
  googleIosClientId: ''  // 아이폰 앱만 필요: 'iOS' 종류의 클라이언트 ID
};
