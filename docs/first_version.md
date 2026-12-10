# 첫 버전: 노트북 + DroidCam + Telegram

> 이 문서는 **개발 과정 기록**이다. 지금 OpticCall은 휴대폰 환자 앱과 간호사 앱(웹앱)으로 동작하며, 알람은 **Firebase로 연결된 간호사 앱**이 울린다. Telegram은 쓰지 않는다.
> 최종 버전 설명은 [README](../README.md)를 본다.

처음에는 휴대폰을 DroidCam으로 PC 웹캠처럼 연결하고, PC에서 파이썬으로 판정한 뒤 Telegram으로 알림을 보냈다.
판정 로직(응시·EAR·호출 흐름)은 이 버전에서 만들고 시험한 뒤 휴대폰 앱(`webapp/core`)으로 그대로 옮겼다.
저장소의 파이썬 파일과 `python run_tests.py` 자동 시험은 이 판정 로직 원형을 확인하기 위해 남겨 두었다.

<img width="996" height="712" alt="첫 버전 시스템 아키텍처" src="https://github.com/user-attachments/assets/2082d37a-7b7a-485e-b734-260a4220a776" />

## 맡은 부분
| 팀원 | 첫 버전에서 맡은 부분 |
| --- | --- |
| 박솔민 | 시선 인식 → 호출 판정 → 음성 안내 (1~6단계), 사용자 시험 도구 |
| 박수린 | Telegram 알림과 통합 실행 (7~8단계), 간호사 응답 확인, 설정 화면 · 실행 파일(.exe) |

## 사용 기술
Python 3.13, OpenCV, MediaPipe Face Landmarker, DroidCam, Windows SAPI(음성), Telegram Bot API

## 파일 구조
```text
OpticCall/
├── main.py                  # 전체 실행 (시작 점검 · 호출 판정 · 음성 · 알림 · 호출 기록)
├── settings_app.py          # 설정 화면 (카메라 · 알림 · 환자별 응시 시간)
├── app.py · build_exe.py    # 실행 파일(.exe) 시작점 · 만들기
├── config.py                # 기본 응시·눈 감김 시간, EAR 임계치 등 설정값
├── profiles/                # 사용자별 설정 (users.json), 눈 맞추기 기록
├── input/camera_stream.py   # DroidCam 영상 수신 (OpenCV)
├── vision/                  # MediaPipe 랜드마크 추출 · 응시 · EAR 계산
├── decision/                # 호출 판정 (call_controller.py)
├── output/                  # Windows 음성 · Telegram 알림
├── telegram_setup.py        # 알림 수신자 확인 · 테스트 알림
├── run_tests.py · test_*.py # 자동 시험 한 번에 실행 · 시험 파일
├── scenario_test.py         # 사용자 시험 도구와 결과표
├── docs/                    # 첫 버전 아키텍처 · 유스케이스 그림 (architecture.webp · usecase.png)
├── requirements.txt
└── .env.example
```

## 자동 시험 (카메라 없이 실행)
| 무엇을 확인하나 | 모두 통과했을 때 |
| --- | --- |
| 호출 판정 (`test_call_controller.py`) | `22/22 통과` |
| 알림 (`test_notifier.py`): 재전송, 재호출 표시, 확인 버튼. 가짜 전송이라 실제로 보내지 않음 | `15/15 통과` |
| 사용자 시험 도구 (`test_scenario.py`): 가짜 시선으로 시험 순서와 결과 저장 확인 | `Ran 5 tests … OK` |

```bash
pip install -r requirements.txt
python run_tests.py
```
`.env`나 Telegram 토큰 없이 실행된다. GitHub Actions에서도 자동으로 돈다.

## 1. 설치 (Windows, Python 3.13)
```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```
`models/face_landmarker.task`(MediaPipe 얼굴 모델)가 있어야 한다.

## 2. 설정 파일 만들기
`.env.example`을 복사해 `.env`로 이름을 바꾸고 값을 채운다. (`.env`는 GitHub에 올라가지 않는다)

| 항목 | 내용 |
| --- | --- |
| `CAMERA_SOURCE` | DroidCam 앱에 보이는 IP (예: `10.22.9.230`), USB·웹캠이면 장치 번호 (예: `1`) |
| `TELEGRAM_BOT_TOKEN` | BotFather에게 받은 봇 토큰 |
| `TELEGRAM_CHAT_IDS` | 알림 받을 사람의 Chat ID (쉼표로 여러 명), `python telegram_setup.py`로 확인 |
| `BED_LABEL` | 알림에 표시할 침상 이름 |

알림 받을 사람은 Telegram에서 봇을 찾아 **시작**을 누른 뒤, `python telegram_setup.py --test`로 테스트 알림을 받아 본다.

설정 화면을 쓰면 `.env`를 직접 고치지 않아도 된다: `python settings_app.py` → 값 입력 → **[저장하고 시작]**

## 3. 실행
```bash
python main.py
```
시작할 때 카메라 · 사용자 응시 시간 · Telegram 알림을 점검하고, "옵틱콜을 시작합니다" 음성이 나오면 사용할 수 있다. 종료는 영상 창에서 `q` 또는 `ESC`.

| 옵션 | 내용 |
| --- | --- |
| `--user 이름` | 그 사람의 응시 시간(`profiles/users.json`)·개인 보정값 사용 (없으면 공통 기준) |
| `--camera IP` | 이번 실행만 다른 카메라 사용 |
| `--no-window` | 영상 창 없이 실행 (종료: Ctrl+C) |
| `--no-notify` | Telegram 알림 없이 실행 (연습·시연용) |

사용자별 응시 시간 설정: `python -m profiles.profile_manager --user 이름 --set first_gaze_sec=3`

호출 기록은 `logs/call_history.csv`에 쌓인다 (질문 · 호출 · 취소 · 알림 전송 결과와 걸린 시간).

## 사람이 직접 하는 시험 (카메라 필요, 한 사람당 약 5분)
```bash
python scenario_test.py --name 시험자A --note 안경
```
음성 안내에 따라 호출 3번(보고 → 질문 → 다시 보기), 취소 2번(보고 → 질문 → 눈 감기), 60초 딴 데 보기(질문·호출이 없어야 성공)를 차례로 한다.
`--notify`를 붙이면 실제 Telegram 알림('[시험]' 표시)과 '확인' 버튼까지 시간을 잰다. 결과는 `results/`에 저장되고(GitHub에는 올리지 않음), 전체 결과표는 `python scenario_test.py --report`.

`test_camera.py` · `test_landmarks.py` · `test_features.py` · `test_call_flow.py`(카메라)와 `test_tts.py`(스피커)도 장비가 있어야 하는 확인용 프로그램이다.

[`profiles/calibration_results.csv`](../profiles/calibration_results.csv)는 2026년 11월 6일 이 버전을 개발하며 두 사람의 눈 맞추기를 반복한 기록이다. 기준을 조정하던 때의 값이라 실패와 높은 오판정도 들어 있으며, 지금 휴대폰 앱의 성능을 나타내지 않는다.

## 실행 파일(.exe) 만들기
```bash
pip install pyinstaller
python build_exe.py
```
`dist/OpticCall/` 폴더를 통째로 복사하면 파이썬이 없는 PC에서도 `OpticCall.exe`를 더블클릭해 설정 화면 → 실행할 수 있다. (`.env`, `profiles/`, `logs/`는 exe 옆에 만들어진다)
