# Создание проекта Supabase

Названия кнопок в Supabase иногда меняются. Если чего-то нет на экране, напишите, что вы видите.

## 1. Аккаунт
1. Откройте https://supabase.com
2. Нажмите **Start your project** (справа вверху).
3. Нажмите **Continue with GitHub**, войдите как `akramov-sm` и нажмите **Authorize supabase**.

## 2. Проект
1. Если попросят создать организацию: **Name** — `WesternBrew`, **Plan** — `Free`, нажмите **Create organization**.
2. Нажмите **New project**.
3. **Project name** — `western-brew`.
4. **Database Password** — нажмите **Generate a password**, скопируйте пароль и сохраните в связке ключей или менеджере паролей. В чат не присылайте.
5. **Region** — `South Asia (Mumbai)`: он ближе к Ташкенту, чем европейские.
6. Нажмите **Create new project** и подождите 1–2 минуты.

## 3. Таблицы и меню
1. Откройте приложение **Терминал** и выполните (команда копирует весь SQL в буфер обмена):

```bash
cd /Users/zukhro/Desktop/SkillQuest/AI-Workspace && cat supabase/migrations/*.sql supabase/seed.sql | LC_CTYPE=UTF-8 pbcopy
```

2. В Supabase в меню слева нажмите **SQL Editor**.
3. Нажмите **+** → **Create a new snippet**.
4. Кликните в поле редактора и нажмите `Cmd + V`.
5. Нажмите **Run** (или `Cmd + Enter`). Если появится предупреждение о «destructive operations», нажмите **Run this query**: в новом пустом проекте удалять нечего.
6. Внизу должно быть `Success`. Если ошибка, скопируйте её текст и пришлите. Повторно тот же SQL не запускайте.
7. Проверка: слева **Table Editor** → таблица `menu_items`, в ней 194 строки.

## 4. Ключи для сайта
1. В Терминале создайте файл настроек и откройте его:

```bash
cd /Users/zukhro/Desktop/SkillQuest/AI-Workspace && cp -n .env.example .env.local; open -e .env.local
```

2. В Supabase нажмите **Connect** вверху страницы и скопируйте **Project URL**. Вставьте после `NEXT_PUBLIC_SUPABASE_URL=`.
3. Слева внизу **Project Settings** (шестерёнка) → **API Keys**. Скопируйте **Publishable key** (начинается с `sb_publishable_`) и вставьте после `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=`.
4. Сохраните файл: `Cmd + S`.

**Secret key** сейчас не нужен. Ключи в чат не присылайте: `.env.local` не попадает в git.
