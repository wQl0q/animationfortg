import os
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import Application, CommandHandler

WEBAPP_URL = os.environ.get("WEBAPP_URL", "").strip()
BOT_TOKEN = os.environ.get("BOT_TOKEN", "").strip()

async def start(update, context):
    if not WEBAPP_URL.startswith("https://"):
        await update.message.reply_text(
            "Мини-приложение ещё не настроено. Добавьте HTTPS-ссылку в переменную WEBAPP_URL."
        )
        return
    keyboard = [[InlineKeyboardButton("Открыть Любимость", web_app=WebAppInfo(url=WEBAPP_URL))]]
    await update.message.reply_text(
        "Нажми кнопку, чтобы открыть Любимость.",
        reply_markup=InlineKeyboardMarkup(keyboard)
    )

def main():
    if not BOT_TOKEN:
        raise RuntimeError("Укажите BOT_TOKEN в переменных окружения.")
    app = Application.builder().token(BOT_TOKEN).build()
    app.add_handler(CommandHandler("start", start))
    app.run_polling()

if __name__ == "__main__":
    main()