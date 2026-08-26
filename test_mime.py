from email.mime.text import MIMEText

try:
    MIMEText("⏰", "html")
    print("MIMEText success")
except Exception as e:
    print("MIMEText error:", type(e), e)
