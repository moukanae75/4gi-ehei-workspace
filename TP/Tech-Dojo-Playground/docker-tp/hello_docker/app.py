from flask import Flask
import redis
import os

app = Flask(__name__)

# الاتصال بحاوية Redis باستخدام اسم الخدمة "cache" كعنوان مضيف (Hostname)
redis_host = os.getenv("REDIS_HOST", "cache")
db = redis.Redis(host=redis_host, port=6379, decode_responses=True)

@app.route("/")
def hello():
    # زيادة عداد الزيارات داخل حاوية Redis
    visits = db.incr("counter")
    return f"""
    <html dir="rtl">
        <body style="font-family: sans-serif; text-align: center; margin-top: 100px;">
            <h1>مرحباً بك في تطبيق Docker Compose! 🚀</h1>
            <p>تمت زيارة هذه الصفحة <strong>{visits}</strong> مرة.</p>
            <p style="color: gray;">يتم جلب هذا الرقم من حاوية Redis المعزولة عبر الشبكة الداخلية.</p>
        </body>
    </html>
    """

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)