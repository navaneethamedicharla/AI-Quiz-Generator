import urllib.request
import urllib.parse
import json

# Test data
test_content = "Python is a high-level programming language created by Guido van Rossum. Variables store data values. Functions are defined with def. Lists are ordered collections."

data = urllib.parse.urlencode({
    'text_content': test_content,
    'num_questions': 3,
    'difficulty': 'Simple'
}).encode()

req = urllib.request.Request('http://127.0.0.1:8000/generate-quiz', data=data, method='POST')

try:
    resp = urllib.request.urlopen(req)
    result = json.loads(resp.read().decode())
    print("SUCCESS! Quiz generated:")
    print(json.dumps(result, indent=2))
except urllib.error.HTTPError as e:
    print(f"HTTP Error {e.code}: {e.read().decode()}")
except Exception as e:
    print(f"Error: {e}")