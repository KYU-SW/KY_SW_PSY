# 카메라·스피커·텔레그램 없이 되는 자동 시험을 한 번에 돌린다 (하나라도 실패하면 종료 코드 1)
#   python run_tests.py
import os
import subprocess
import sys

TESTS = ["test_call_controller.py", "test_notifier.py", "test_scenario.py"]

env = {**os.environ, "PYTHONIOENCODING": "utf-8"}
failed = []
for name in TESTS:
    print(f"\n===== {name} =====", flush=True)
    if subprocess.run([sys.executable, name], env=env, cwd=os.path.dirname(os.path.abspath(__file__))).returncode:
        failed.append(name)

print("\n실패: " + ", ".join(failed) if failed else f"\n자동 시험 {len(TESTS)}개 파일 모두 통과", flush=True)
sys.exit(1 if failed else 0)
