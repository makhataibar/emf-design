# Install EMF Design in a terminal

[English](https://makhataibar.github.io/emf-design/en/claude/) · [Русский](https://makhataibar.github.io/emf-design/ru/claude/) · [Қазақша](https://makhataibar.github.io/emf-design/kk/claude/)

EMF Design `1.0.0` · [GitHub marketplace](https://github.com/makhataibar/emf-design/releases/tag/claude-v1.0.0) · [Claude Code setup](https://code.claude.com/docs/en/quickstart)

- **EN** Open a terminal with Git and Claude Code installed. Review the release before installing. Installation and verification need no AI request. Using the six skills requires Claude Code access.
- **RU** Откройте терминал с установленными Git и Claude Code. Перед установкой проверьте релиз. Для установки и проверки не нужны запросы к ИИ. Для работы с шестью навыками нужен доступ к Claude Code.
- **KK** Git пен Claude Code орнатылған компьютерде терминалды ашыңыз. Орнатпас бұрын шығарылымды тексеріңіз. Орнату және тексеру үшін ЖИ-ге сұрау жіберудің қажеті жоқ. Алты дағдыны пайдалану үшін Claude Code қызметіне қол жеткізу қажет.

## 1. Install · Установка · Орнату

**Claude Code 2.1.292+** · Check with `claude --version` · Проверьте версию · Нұсқасын тексеріңіз

```sh
claude plugin install emf-design --marketplace makhataibar/emf-design#claude-v1.0.0
```

### If the shortcut is unavailable · Если команда недоступна · Пәрмен қолжетімсіз болса

Run these commands one at a time. Выполните команды по очереди. Пәрмендерді кезекпен орындаңыз.

```sh
claude plugin marketplace add makhataibar/emf-design#claude-v1.0.0
```

```sh
claude plugin install emf-design@emf-design
```

## 2. Verify · Проверка · Тексеру

```sh
claude plugin list
```

- **EN** Check that `emf-design@emf-design` is enabled and matches the version above. If missing, try the two commands above. If disabled, run the command below and check again.
- **RU** Убедитесь, что `emf-design@emf-design` включён и версия совпадает с указанной выше. Если плагина нет, выполните две команды установки. Если он отключён, выполните команду ниже и повторите проверку.
- **KK** `emf-design@emf-design` қосулы екенін және нұсқасы жоғарыда көрсетілген нұсқаға сай екенін тексеріңіз. Плагин тізімде болмаса, екі орнату пәрменін орындаңыз. Өшірулі болса, төмендегі пәрменді орындап, қайта тексеріңіз.

```sh
claude plugin enable emf-design@emf-design
```

## Switch to a newer stable version

The tag pins this installation to a release. For a user-scope install, keep your previous tag for rollback. Remove the old version and marketplace, then follow the instructions for the [new stable release](https://github.com/makhataibar/emf-design/releases).

```sh
claude plugin uninstall emf-design@emf-design --keep-data
claude plugin marketplace remove emf-design
```

To try the downloadable ZIP for one session with Claude Code access, unzip it into an empty folder and run `claude --plugin-dir /path/to/extracted-folder`. Choose the folder that contains `.claude-plugin/plugin.json`. Use fictional data and redacted images.
