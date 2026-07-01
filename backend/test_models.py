import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()
client = Groq(api_key=os.getenv("GROQ_API_KEY"))
models = client.models.list()
with open("available_models.txt", "w") as f:
    for m in models:
        f.write(str(m) + "\n")
print("Models written to available_models.txt")