# 디지털 일기장 — Network Media 기말 프로젝트

영상 배경 위에서 차분하게 일기를 쓰는 웹 일기장입니다.

- **Writing**: 왼쪽 위 작성 칸(제목·내용), + 새로 쓰기, Posts(일기 목록), Save. 저장하거나 쓰다가 오래 멈추면 화면이 어두워지며 명언이 나타나고, 쓴 만큼 게이지가 차서 100마다 별을 받음(최대 5개). 별이 늘수록 글쓰기 제한이 생김(상시 명언 → 최소 500자 → 욕설 금지 → 맞춤법 검사 → 제목 고정)
- **Background**: YouTube 또는 mp4 주소로 배경 영상 변경, 재생/정지·탐색, 밝기·음량·효과음 크기 조절, 영상 조작 모드(광고 건너뛰기)

일기와 설정은 브라우저의 localStorage에만 저장되며 서버로 전송되지 않습니다.

HTML · CSS · JavaScript (프레임워크 없음)

## 출처

- 효과음: *Rain World* (© Videocult) UI 효과음 — [cookiecaker/Rain-World-Sounds](https://github.com/cookiecaker/Rain-World-Sounds)에서 가져와 길이와 음량만 조정. 과제용 비상업적 사용이며, 권리는 원저작자에게 있습니다.
- 명언: 각 카드에 마우스를 올리면 출처(책·편지·일기)가 표시됩니다. 한국어 번역은 직접 했습니다.
- 일기 카드 호버 효과 참고: [Button Hover Effects (Aaron Iker, CodePen)](https://codepen.io/aaroniker/pen/bGGVMbY)
- 버튼 디자인 참고: [CSS 버튼 디자인 스타일 모음 (inpa)](https://inpa.tistory.com/entry/CSS-%F0%9F%92%8D-%EB%B2%84%ED%8A%BC-%EB%94%94%EC%9E%90%EC%9D%B8-%EB%AA%A8%EC%9D%8C)
- 욕설·비속어 목록: [badwords-ko](https://www.npmjs.com/package/badwords-ko) (MIT License, © 2015 Michael Price)
- 저장 거부·URL 잠금 효과 참고: [Button Collection (alphardex, CodePen)](https://codepen.io/alphardex/pen/VwwVLdM) 의 Through, Cross Bar
- 별 안내 메시지·포인트 알림 효과 참고: [Black&White Button (yuhomyan, CodePen)](https://codepen.io/yuhomyan/pen/LYNVVNO) 첫 줄 6번째 버튼, 3번째 줄 첫 번째 버튼
- 글꼴: 네이버 [나눔스퀘어, 나눔스퀘어_ac](https://hangeul.naver.com/font) (SIL Open Font License 1.1). 웹용 파일은 npm `@kfonts` 패키지에서 가져왔습니다.
