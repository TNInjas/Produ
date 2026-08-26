from email.mime.text import MIMEText

m = MIMEText("⏰", "html")
print(m.get_payload())
print(m.as_string())
