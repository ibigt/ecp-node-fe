with open(r"d:\Code\Antigravity\EdgeAI\src\mock\mockData.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Search for initialRealTimeRecords definition
found = False
for idx, line in enumerate(lines):
    if "initialRealTimeRecords" in line:
        found = True
        print(f"Line {idx+1}: {line.strip()}")
        # Print the next 20 lines
        for i in range(1, 30):
            print(lines[idx+i].strip())
        break
if not found:
    print("initialRealTimeRecords not found in mockData.js")
