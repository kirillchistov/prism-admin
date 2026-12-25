import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DEMO_CLIENTS } from "./demos.ts";
import { renderDocument } from "./pages.ts";
import { APP_ROUTES } from "./routes.ts";
import { briefSource, decodeSession, encodeSession } from "./session.ts";
import { decodeDeal, decodeMarket } from "./segment-session.ts";

const paths = ["/", ...APP_ROUTES.map((route) => route.path)];

function skillBlock(html: string, id: string): string {
  const start = html.indexOf(`data-skill="${id}"`);
  assert.equal(start > 0, true, id);
  const end = html.indexOf("</li>", start);
  return html.slice(start, end);
}

describe("landing and demo shell", () => {
  it("keeps the old claims off every screen", () => {
    for (const path of paths) {
      const html = renderDocument(path).replaceAll("не ROMI", "");
      assert.equal(html.includes("775 000"), false, path);
      assert.equal(html.includes("327%"), false, path);
      assert.equal(html.includes("9 900"), false, path);
      assert.equal(html.includes("24 900"), false, path);
      assert.equal(html.includes("Войти"), path === "/profile", path);
      assert.equal(html.includes("Атлант"), false, path);
      assert.equal(/ROI/i.test(html), false, path);
    }
  });

  it("keeps an account on the profile and leaves the calculation open", () => {
    const profile = renderDocument("/profile");
    assert.equal(profile.includes('id="sign-in"'), true);
    assert.equal(profile.includes('type="password"'), true);
    assert.equal(profile.includes("Создать аккаунт"), true);
    assert.equal(profile.includes("Расчёт от входа не меняется."), true);
    assert.equal(profile.includes("DATABASE_URL"), false);
    const dashboard = renderDocument("/dashboard");
    assert.equal(dashboard.includes('id="sign-in"'), false);
    assert.equal(dashboard.includes("Войти"), false);
  });

  it("sends the landing into the brief and shows the sample test with its label", () => {
    const landing = renderDocument("/");
    assert.equal(landing.includes('href="/demo"'), true);
    assert.equal(landing.includes('href="/clients"'), true);
    assert.equal(landing.includes("звонки"), true);
    assert.match(landing, /10 000 ₽/);
    assert.match(landing, /6–34/);
    assert.equal(landing.includes("Остаётся у вас"), true);
    assert.equal(landing.includes('id="tour"'), true);
    assert.equal(landing.includes("Куда отдать бюджет этого месяца?"), true);
    assert.equal(landing.includes("Ту же проверку продолжаем."), true);
    assert.equal(landing.includes("источник: карта"), true);
    assert.equal(landing.includes("не чат"), false);
    assert.equal(landing.includes("Выручку не обещаем"), false);
    assert.equal(landing.includes("рекламу не запускаем"), false);
    const dashboard = renderDocument("/dashboard");
    assert.match(dashboard, /10 000 ₽/);
    assert.equal(dashboard.includes(">Допущение<"), true);
    assert.equal(dashboard.includes("Пример для клиента «Оптика»"), true);
    assert.equal(dashboard.includes("Заработано"), false);
  });

  it("keeps the brief fields and refuses ad copy", () => {
    const demo = renderDocument("/demo");
    assert.equal(demo.includes('name="cabinetPriceRub"'), true);
    assert.equal(demo.includes('name="currentSpendRub"'), true);
    const content = renderDocument("/content");
    assert.equal(content.includes("не готовит"), true);
    assert.equal(content.includes("Заголовок"), false);
  });

  it("carries a saved brief onto the dashboard and the chosen plan", () => {
    const small = briefSource({
      brief: { category: "clinic", monthlyBudgetRub: 3_000, horizonWeeks: 8 },
      scenarioId: null,
    });
    const dashboard = renderDocument("/dashboard", small);
    assert.equal(dashboard.includes("Ваш бриф"), true);
    assert.equal(dashboard.includes("Клиника"), true);
    assert.equal(dashboard.includes("Пример оптики"), false);
    assert.match(dashboard, /0 ₽/);

    const quoted = briefSource({
      brief: {
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        twogis: { city: "moscow", priceGroup: 5 },
      },
      scenarioId: "test_one_channel",
    });
    const quotedHtml = renderDocument("/dashboard", quoted);
    assert.match(quotedHtml, /7 637,50 ₽/);
    assert.equal(quotedHtml.includes("Бенчмарк"), true);

    const cabinet = briefSource({
      brief: {
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        mapsCabinet: { priceRub: 11_400, termDays: 90 },
      },
      scenarioId: "maps_cabinet",
    });
    const report = renderDocument("/report", cabinet);
    assert.equal(report.includes("прогноз звонков не строится"), true);
    assert.equal(report.includes("Запустить только"), false);
    assert.equal(report.includes("Весь срок кабинета"), true);
    assert.equal(report.includes('name="weekSpendRub"'), false);
    assert.equal(report.includes('name="weekCalls"'), true);
    assert.equal(renderDocument("/demo", cabinet).includes('value="11400"'), true);
    assert.equal(renderDocument("/analytics", cabinet).includes("Авито"), false);
  });

  it("drops a stored brief the kernel would reject", () => {
    assert.equal(decodeSession(null), null);
    assert.equal(decodeSession("не json"), null);
    const saved = decodeSession(
      encodeSession({
        brief: { category: "autoservice", monthlyBudgetRub: 50_000, horizonWeeks: 6 },
        scenarioId: "hold",
      }),
    );
    assert.equal(saved?.scenarioId, null);
    assert.equal(saved?.brief.category, "autoservice");
    assert.equal(saved?.origin, "brief");
    const scored = decodeSession(
      encodeSession({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        usefulness: 4,
      }),
    );
    assert.equal(scored?.usefulness, 4);
    const dropped = decodeSession(
      JSON.stringify({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        usefulness: 9,
      }),
    );
    assert.equal(dropped?.usefulness, undefined);
  });

  it("keeps a sample scenario choice on the example banner", () => {
    const saved = decodeSession(
      encodeSession({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "do_not_spend",
        origin: "sample",
      }),
    );
    assert.equal(saved?.origin, "sample");
    assert.equal(saved?.scenarioId, "do_not_spend");
    const dashboard = renderDocument("/dashboard", briefSource(saved!));
    assert.equal(dashboard.includes("Салон оптики"), true);
    assert.equal(dashboard.includes("CPL до 1 500 ₽"), true);
    assert.equal(dashboard.includes("Ваш бриф"), false);
    assert.equal(dashboard.includes("Не тратить"), true);
    assert.equal(dashboard.includes('id="forget-brief"'), true);
    const advisor = renderDocument("/advisor");
    assert.equal(advisor.includes("Сейчас на экранах"), true);
    assert.equal(advisor.includes("Показать на экранах"), true);
    assert.equal(advisor.includes('id="plan"'), true);
  });

  it("shows the chosen scenario on the dashboard, leads, traffic and sales", () => {
    const dashboard = renderDocument("/dashboard");
    assert.equal(dashboard.includes("Проверить один канал"), true);
    assert.equal(dashboard.includes("2ГИС"), true);
    assert.match(dashboard, /6–34/);
    assert.equal(dashboard.includes("Остаётся"), true);
    assert.equal(dashboard.includes("сумма проверки одного канала"), true);
    assert.match(dashboard, /class="hint-body" hidden/);
    assert.equal(dashboard.includes("Задачи на неделю для подрядчика."), true);
    assert.match(renderDocument("/analytics"), /2ГИС[\s\S]{0,120}проверка/);
    assert.match(renderDocument("/leads"), /6–34/);
    assert.equal(renderDocument("/sales").includes("Потолок потерь"), true);
    assert.equal(renderDocument("/sales").includes("сколько можно потерять"), true);
    assert.equal(renderDocument("/leads").includes("это звонок"), true);
    const report = renderDocument("/report");
    assert.equal(report.includes("Задачи на неделю для подрядчика."), true);
    assert.equal(report.includes("Чеклист"), true);
    assert.equal(report.includes("Насколько этот план полезен?"), true);
    assert.equal(report.includes("Только «2ГИС»."), true);
    assert.equal(report.includes('name="callSource"'), true);
    assert.equal(report.includes("Не назван"), true);
    assert.equal(report.includes(">Правило<"), true);
    assert.equal(renderDocument("/analytics").includes("уже можно прочитать"), true);
    assert.equal(renderDocument("/profile").includes("Проверить один канал"), true);
    assert.equal(renderDocument("/profile").includes("пока нет"), true);
  });

  it("walks the example, the chosen scenario, the plan and the sheet", () => {
    const dashboard = renderDocument("/dashboard");
    assert.equal(dashboard.includes('aria-label="Шаги"'), true);
    assert.match(dashboard, /aria-current="step">Пример/);
    assert.equal(dashboard.includes('href="/advisor"'), true);
    assert.equal(dashboard.includes('href="/report#plan"'), true);
    assert.equal(dashboard.includes('href="/report#sheet"'), true);
    const advisor = renderDocument("/advisor");
    assert.match(advisor, /aria-current="step">Сценарий/);
    assert.equal(advisor.includes('aria-current="step">Пример'), false);
    const report = renderDocument("/report");
    assert.match(report, /aria-current="step">План/);
    assert.match(report, /aria-current="step">Чеклист/);
    assert.equal(report.includes('id="plan"'), true);
    assert.equal(report.includes('id="sheet"'), true);
    assert.equal(report.includes("Только «2ГИС»."), true);
    assert.equal(renderDocument("/sales").includes('aria-label="Шаги"'), false);
    assert.equal(renderDocument("/").includes('aria-label="Шаги"'), false);
    const demo = renderDocument("/demo");
    assert.equal(demo.includes('aria-label="Шаги"'), true);
    assert.equal(demo.includes('id="plan"'), true);
    assert.equal(demo.includes('id="sheet"'), true);
    assert.equal(demo.includes("Шесть ответов"), true);
    const own = renderDocument(
      "/dashboard",
      briefSource({
        brief: { category: "clinic", monthlyBudgetRub: 3_000, horizonWeeks: 8 },
        scenarioId: null,
      }),
    );
    assert.match(own, /aria-current="step">Ваш бриф/);
    assert.equal(own.includes('aria-current="step">Пример'), false);
  });

  it("shows a recorded week as a fact and leaves the sample test in place", () => {
    const source = briefSource({
      brief: {
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        weekCount: { channel: "twogis", spendRub: 2_000, calls: 3 },
      },
      scenarioId: "test_one_channel",
      origin: "sample",
    });
    const dashboard = renderDocument("/dashboard", source);
    assert.equal(dashboard.includes("«2ГИС»: 2 000 ₽ и 3 звонков за неделю."), true);
    assert.equal(dashboard.includes(">Факт<"), true);
    assert.equal(dashboard.includes("Предел потерь и диапазон звонков — в задачах выше."), true);
    assert.equal(renderDocument("/dashboard").includes("Запись за неделю появится здесь, когда вы заполните чеклист."), true);
    assert.match(dashboard, /10 000 ₽/);
    assert.match(dashboard, /6–34/);
    assert.equal(dashboard.includes("замеров нет"), false);
    assert.equal(dashboard.includes('id="forget-brief"'), true);
    const report = renderDocument("/report", source);
    assert.equal(report.includes('name="weekSpendRub"'), true);
    assert.equal(report.includes('name="weekCalls"'), true);
    assert.equal(report.includes('name="planWeek"'), true);
    assert.equal(report.includes("Не выбрана"), true);
    assert.equal(report.includes('value="4"'), true);
    assert.equal(report.includes("data-drop-week"), true);
    assert.equal(renderDocument("/report").includes("data-drop-week"), false);
    assert.equal(report.includes('name="weekSource"'), false);
    assert.equal(report.includes('name="weekSpendRub" value="2000"'), false);
    assert.equal(report.includes('name="weekCalls" value="3"'), false);
    const several = briefSource({
      brief: {
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        weekCounts: [
          { channel: "twogis", spendRub: 2_000, calls: 3 },
          { channel: "twogis", spendRub: 1_500, calls: 1 },
        ],
      },
      scenarioId: "test_one_channel",
      origin: "sample",
    });
    const listed = renderDocument("/dashboard", several);
    assert.equal(listed.includes("2 000 ₽ и 3 звонков за неделю."), true);
    assert.equal(listed.includes("1 500 ₽ и 1 звонков за неделю."), true);
    assert.match(listed, /10 000 ₽/);
    assert.match(listed, /6–34/);
    const profile = renderDocument("/profile", several);
    assert.equal(profile.includes("1 500 ₽ и 1 звонков"), true);
    assert.equal(profile.includes("1 500 ₽ в пределах потолка 10 000 ₽. 1 звонков ниже диапазона 6–34."), true);
    assert.equal(renderDocument("/profile", source).includes("2 000 ₽ и 3 звонков"), true);
    const sales = renderDocument("/sales", several);
    assert.equal(sales.includes(">10 000 ₽<"), true);
    assert.equal(sales.includes(">90 000 ₽<"), true);
    assert.equal(sales.includes("2 000 ₽ в пределах потолка 10 000 ₽."), true);
    assert.equal(sales.includes("1 500 ₽ в пределах потолка 10 000 ₽."), true);
    assert.equal(sales.includes("3 500"), false);
    const leads = renderDocument("/leads", several);
    assert.equal(leads.includes(">6–34<"), true);
    assert.equal(leads.includes("3 звонков ниже диапазона 6–34."), true);
    assert.equal(leads.includes("1 звонков ниже диапазона 6–34."), true);
    assert.equal(renderDocument("/traffic", several).includes("ниже диапазона"), false);
    assert.equal(renderDocument("/competitors", several).includes("ниже диапазона"), false);
    assert.equal(renderDocument("/content", several).includes("ниже диапазона"), false);
    assert.equal(renderDocument("/demo", source).includes("2 000 ₽ и 3 звонков"), true);
    assert.equal(renderDocument("/demo", source).includes("Шесть ответов"), true);
  });

  it("keeps the ceiling and the missing call range when the scenario does not forecast calls", () => {
    const quiet = briefSource({
      brief: { category: "optics", monthlyBudgetRub: 3_000, horizonWeeks: 8, weekCount: { calls: 4 } },
      scenarioId: "do_not_spend",
    });
    const sales = renderDocument("/sales", quiet);
    assert.equal(sales.includes(">0 ₽<"), true);
    assert.equal(sales.includes("Расход за неделю пока не записан."), true);
    assert.equal(sales.includes("4 звонков"), false);
    const leads = renderDocument("/leads", quiet);
    assert.equal(leads.includes("В этом сценарии звонки не считаем."), true);
    assert.equal(leads.includes("Диапазона для сравнения нет."), true);
    assert.equal(leads.includes(">не считаем<"), true);

    const cabinet = briefSource({
      brief: {
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        mapsCabinet: { priceRub: 11_400, termDays: 90 },
        weekCount: { calls: 2 },
      },
      scenarioId: "maps_cabinet",
    });
    const cabinetLeads = renderDocument("/leads", cabinet);
    assert.equal(cabinetLeads.includes("Диапазона для сравнения нет."), true);
    assert.equal(cabinetLeads.includes(">не считаем<"), true);
    assert.equal(cabinetLeads.includes("11 400"), false);
    const cabinetSales = renderDocument("/sales", cabinet);
    assert.equal(cabinetSales.includes(">11 400 ₽<"), true);
    assert.equal(cabinetSales.includes(">100 000 ₽<"), true);
    assert.equal(cabinetSales.includes("Расход за неделю пока не записан."), true);
  });

  it("opens ready skills on the screens that already show the calculation", () => {
    const html = renderDocument("/skills");
    assert.equal(html.includes("<h1>Навыки</h1>"), true);
    assert.equal(html.includes('aria-label="Шаги"'), false);
    assert.equal(html.includes("Посчитать"), false);
    assert.equal(html.includes("YCLIENTS"), false);
    assert.equal(/6–34/.test(html), false);
    assert.equal(html.includes("10 000"), false);
    const owner = skillBlock(html, "owner-context");
    assert.equal(owner.includes('href="/profile"'), true);
    assert.equal(owner.includes('href="/demo"'), true);
    assert.equal(owner.includes(">Профиль<"), true);
    assert.equal(owner.includes(">Бриф<"), true);
    const evidence = skillBlock(html, "evidence");
    assert.equal(evidence.includes('href="/advisor"'), true);
    const sheet = skillBlock(html, "week-sheet");
    assert.equal(sheet.includes('href="/report"'), true);
    const floors = skillBlock(html, "channel-floors");
    assert.equal(floors.includes('href="/analytics"'), true);
    assert.equal(skillBlock(html, "card-checklist").includes('href="/competitors#card"'), true);
    assert.equal(skillBlock(html, "ads-marking").includes('href="/content#marking"'), true);
    assert.equal(skillBlock(html, "reviews").includes('href="/competitors#review"'), true);
    assert.equal(skillBlock(html, "explain-words").includes('href="/advisor#explain"'), true);
    assert.equal(skillBlock(html, "owner-facts").includes('href="/analytics#export"'), true);
    const read = skillBlock(html, "cabinet-read");
    assert.equal(read.includes('href="/analytics#read"'), true);
    assert.equal(read.includes(">Чтение<"), true);
    assert.equal(read.includes("<button"), false);
    assert.equal(html.includes("Экран для него ещё не открыт."), false);
    assert.equal(html.includes("<h2>Дальше</h2>"), false);
    assert.equal(html.includes("<h2>Черновики</h2>"), true);
    assert.equal(skillBlock(html, "local-copy").includes('href="/content#draft"'), true);
    assert.equal(skillBlock(html, "social-local").includes('href="/content#post"'), true);
    assert.equal(skillBlock(html, "card-profile").includes('href="/content#place"'), true);
    assert.equal(html.includes("Посчитать"), false);
    const corridorSkills = renderDocument("/skills", undefined, undefined, undefined, "?from=corridor");
    assert.equal(corridorSkills.includes("corridor-shell"), true);
    assert.equal(corridorSkills.includes('href="/moves"'), true);
    assert.equal(corridorSkills.includes('href="/plan"'), true);
    assert.equal(corridorSkills.includes('href="/week#export"'), true);
    assert.equal(corridorSkills.includes('href="/advisor"'), false);
    assert.equal(corridorSkills.includes("10 000"), false);
    const shopSkills = renderDocument("/skills", undefined, undefined, undefined, "?from=shop");
    assert.equal(shopSkills.includes("corridor-shell"), true);
    assert.equal(shopSkills.includes('href="/shop/week"'), true);
    const dealSkills = renderDocument("/skills", undefined, undefined, undefined, "?from=deal");
    assert.equal(dealSkills.includes("corridor-shell"), true);
    assert.equal(dealSkills.includes('href="/deal/week"'), true);
  });

  it("shows the kernel explanation for the chosen scenario and leaves a model call out", () => {
    const advisor = renderDocument("/advisor");
    const explain = advisor.slice(advisor.indexOf('id="explain"'), advisor.indexOf('id="plan"'));
    assert.equal(explain.includes("Считаем звонки. Выручку не обещаем."), true);
    assert.equal(explain.includes("10 000 ₽"), true);
    assert.match(explain, /6–34/);
    assert.equal(explain.includes("<textarea"), false);
    assert.equal(explain.includes("Спросить"), false);

    const quiet = renderDocument(
      "/advisor",
      briefSource({
        brief: { category: "optics", monthlyBudgetRub: 3_000, horizonWeeks: 8 },
        scenarioId: "do_not_spend",
      }),
    );
    const quietExplain = quiet.slice(quiet.indexOf('id="explain"'), quiet.indexOf('id="plan"'));
    assert.equal(quietExplain.includes("Рекламу не запускаем. Потолок потерь — 0 ₽."), true);
    assert.equal(quietExplain.includes('data-scenario="do_not_spend" aria-current="true"'), true);
    assert.equal(quietExplain.includes("<textarea"), false);
  });

  it("keeps a pasted export as a Metrika fact and leaves the call range on the scenario", () => {
    const plain = renderDocument("/analytics");
    assert.equal(plain.includes("Файла пока нет."), true);
    const emptyRead = plain.slice(plain.indexOf('id="read"'));
    assert.equal(emptyRead.includes("Сначала вставьте файл в блок выше."), true);
    assert.equal(emptyRead.includes("только чтение"), true);
    assert.equal(emptyRead.includes("<textarea"), false);
    assert.equal(emptyRead.includes("<button"), false);
    assert.equal(emptyRead.includes("password"), false);
    assert.equal(plain.includes('name="exportText"'), true);
    assert.equal(/name="exportText"[^>]*value=/.test(plain), false);
    const saved = decodeSession(
      encodeSession({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "sample",
        exportText: "  визиты,12  ",
      }),
    );
    assert.equal(saved?.exportText, "визиты,12");
    assert.equal(decodeSession(encodeSession({ brief: saved!.brief, scenarioId: "test_one_channel", exportText: "   " }))?.exportText, undefined);
    assert.equal(
      decodeSession(
        encodeSession({
          brief: saved!.brief,
          scenarioId: "test_one_channel",
          exportTexts: ["визиты,12", "визиты,8"],
        }),
      )?.exportTexts?.length,
      2,
    );
    const source = briefSource(saved!);
    const traffic = renderDocument("/analytics", source);
    assert.equal(traffic.includes("визиты,12"), true);
    assert.equal(traffic.includes("Яндекс Метрика"), true);
    assert.equal(traffic.includes(">Факт<"), true);
    assert.match(traffic, /10 000 ₽/);
    assert.equal(traffic.includes("6–34"), false);
    const read = traffic.slice(traffic.indexOf('id="read"'));
    assert.equal(read.includes("визиты,12"), true);
    assert.equal(read.includes("Тот же файл, что в блоке выше."), true);
    assert.equal(read.includes("Кабинет мы не открываем."), true);
    assert.equal(read.includes("<textarea"), false);
    assert.equal(read.includes("<button"), false);
    assert.equal(read.includes("YCLIENTS"), false);
    const advisor = renderDocument("/advisor", source);
    assert.equal(advisor.includes("визиты,12"), false);
    assert.match(advisor, /6–34/);
    assert.match(advisor, /10 000 ₽/);
    assert.equal(renderDocument("/dashboard", source).includes("Есть сохранённая выгрузка."), true);
  });

  it("shows the card checklist, the marking reminder and an empty review reply", () => {
    const rivals = renderDocument("/competitors");
    const card = rivals.slice(rivals.indexOf('id="card"'), rivals.indexOf('id="review"'));
    assert.equal(card.includes("Рекламная подписка Яндекс Бизнеса"), true);
    assert.equal(card.includes("Прайс-лист рекламы 2ГИС"), true);
    assert.equal(card.includes("90, 180 или 360 дней"), true);
    assert.equal(card.includes("3 000"), false);
    assert.equal(card.includes("7 637"), false);
    assert.equal(card.includes("10 000"), false);
    const review = rivals.slice(rivals.indexOf('id="review"'));
    assert.equal(review.includes('name="reviewText"'), true);
    assert.equal(review.includes('name="reviewReply"'), true);
    assert.equal(/name="reviewText"[^>]*value=/.test(review), false);
    assert.equal(/name="reviewReply"[^>]*value=/.test(review), false);
    assert.equal(review.includes("Авито"), false);
    assert.equal(review.includes("целевая"), false);
    assert.equal(review.includes("<button"), false);
    assert.equal(review.includes("Посчитать"), false);

    const quoted = briefSource({
      brief: {
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        twogis: { city: "moscow", priceGroup: 5 },
      },
      scenarioId: "test_one_channel",
    });
    const quotedCard = renderDocument("/competitors", quoted);
    assert.equal(quotedCard.includes("Москва и группа уже названы."), true);
    assert.equal(quotedCard.includes("7 637"), false);

    const autoservice = renderDocument(
      "/competitors",
      briefSource({
        brief: { category: "autoservice", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: null,
      }),
    );
    const autoserviceReview = autoservice.slice(autoservice.indexOf('id="review"'));
    assert.equal(autoserviceReview.includes(">Авито<"), true);

    const content = renderDocument("/content");
    assert.equal(content.includes('id="marking"'), true);
    assert.equal(content.includes("erid"), true);
    assert.equal(content.includes("не готовит"), true);
    assert.equal(content.includes("Заголовок"), false);
    const draft = content.slice(content.indexOf('id="draft"'), content.indexOf('id="post"'));
    assert.equal(draft.includes(">Черновик<"), true);
    assert.equal(draft.includes("Запустить только"), true);
    assert.match(draft, /6–34/);
    assert.equal(draft.includes("<textarea"), false);
    assert.equal(draft.includes("Спросить"), false);
    const quiet = renderDocument(
      "/content",
      briefSource({
        brief: { category: "optics", monthlyBudgetRub: 3_000, horizonWeeks: 8 },
        scenarioId: "do_not_spend",
      }),
    );
    const quietDraft = quiet.slice(quiet.indexOf('id="draft"'), quiet.indexOf('id="post"'));
    assert.equal(quietDraft.includes("Рекламу не запускать"), true);
    assert.equal(quietDraft.includes("10 000"), false);
    const place = content.slice(content.indexOf('id="place"'));
    assert.equal(place.includes("Оптика. Сценарий «Проверить один канал»."), true);
    assert.equal(place.includes("<textarea"), false);
    const clinic = renderDocument(
      "/content",
      briefSource({
        brief: { category: "clinic", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: null,
      }),
    );
    assert.equal(clinic.includes("Тексты для медуслуг этот шаг не готовит"), true);
    const clinicDraft = clinic.slice(clinic.indexOf('id="draft"'), clinic.indexOf('id="post"'));
    assert.equal(clinicDraft.includes("Тексты для медуслуг этот шаг не готовит"), true);
    assert.equal(clinicDraft.includes("Запустить только"), false);
  });

  it("shows four segment A clients and walks the sample to its value", () => {
    const html = renderDocument("/clients");
    assert.equal(html.includes("<h1>Клиенты</h1>"), true);
    assert.equal(html.includes('aria-label="Шаги"'), false);
    assert.equal(html.includes("Посчитать"), false);
    const optics = html.slice(html.indexOf('data-demo="optics"'), html.indexOf('data-demo="clinic"'));
    assert.equal(optics.includes("2ГИС"), true);
    assert.equal(optics.includes("10 000 ₽"), true);
    assert.equal(optics.includes("Бюджет месяца: одна проверка на 10% (10 000 ₽)."), true);
    assert.equal(optics.includes("2 000 ₽ и 8 звонков за неделю. Источник: карта."), true);
    assert.equal(optics.includes("8 звонков внутри диапазона 6–34."), true);
    assert.equal(optics.includes("Ту же проверку продолжаем."), true);
    assert.match(optics, /6–34/);
    assert.equal(optics.includes('href="/dashboard?demo=optics"'), true);
    const clinic = html.slice(html.indexOf('data-demo="clinic"'), html.indexOf('data-demo="autoservice"'));
    assert.equal(clinic.includes("Тексты для медуслуг этот шаг не готовит"), true);
    assert.equal(clinic.includes("1 500 ₽ и 2 звонков за неделю. Источник: поиск."), true);
    assert.equal(clinic.includes("2 звонков ниже диапазона 6–34."), true);
    assert.equal(clinic.includes("Авито"), false);
    const autoservice = html.slice(html.indexOf('data-demo="autoservice"'), html.indexOf('data-demo="fitness"'));
    assert.equal(autoservice.includes(">Авито<"), false);
    assert.equal(autoservice.includes("Авито"), true);
    assert.equal(autoservice.includes("8 000 ₽"), true);
    assert.equal(autoservice.includes("9 000 ₽ выше потолка 8 000 ₽."), true);
    assert.equal(autoservice.includes("Потолок этого сценария уже пройден."), true);
    assert.equal(autoservice.includes("Источник: вывеска."), true);
    assert.match(autoservice, /4–20/);
    const fitness = html.slice(html.indexOf('data-demo="fitness"'));
    assert.equal(fitness.includes("2ГИС"), true);
    assert.equal(fitness.includes("Проверить один канал. Авито"), false);
    assert.equal(fitness.includes("Как у оптики: проверка в 2ГИС. Авито в расчёт не входит."), true);
    assert.equal(fitness.includes("2 000 ₽ и 7 звонков за неделю. Источник: повторный."), true);
    assert.equal(fitness.includes("7 звонков внутри диапазона 6–34."), true);
    assert.equal(fitness.includes("Ту же проверку продолжаем."), true);
    assert.equal(fitness.includes('href="/dashboard?demo=fitness"'), true);

    const dash = renderDocument("/dashboard");
    assert.equal(dash.includes('aria-label="Онбординг"'), true);
    assert.equal(dash.includes("Бюджет месяца: одна проверка на 10% (10 000 ₽)."), true);
    assert.equal(dash.includes("8 звонков"), false);
    const opened = renderDocument(
      "/dashboard",
      briefSource({
        brief: DEMO_CLIENTS[0]?.brief ?? { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "sample",
      }),
    );
    assert.equal(opened.includes("Неделя 1. «2ГИС»: 2 000 ₽ и 8 звонков за неделю. Источник: карта."), true);
    assert.equal(opened.includes("Ту же проверку продолжаем. Потолок и диапазон остаются."), true);
    const openedReport = renderDocument(
      "/report",
      briefSource({
        brief: DEMO_CLIENTS[0]?.brief ?? { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "sample",
      }),
    );
    assert.equal(openedReport.includes('name="callSource"'), true);
    assert.equal(openedReport.includes("Источник: карта."), true);
    assert.equal((openedReport.split('class="plan-sheet"')[1] ?? "").includes("Источник: карта"), false);
    const openedSales = renderDocument(
      "/sales",
      briefSource({
        brief: DEMO_CLIENTS[0]?.brief ?? { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "sample",
      }),
    );
    assert.equal(openedSales.includes("Источник: карта."), true);
    const openedLeads = renderDocument(
      "/leads",
      briefSource({
        brief: DEMO_CLIENTS[0]?.brief ?? { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "sample",
      }),
    );
    assert.equal(openedLeads.includes("Источник: карта."), true);
    const openedProfile = renderDocument(
      "/profile",
      briefSource({
        brief: DEMO_CLIENTS[0]?.brief ?? { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "sample",
      }),
    );
    assert.equal(openedProfile.includes("Источник: карта."), true);
    const fitnessDash = renderDocument(
      "/dashboard",
      briefSource({
        brief: DEMO_CLIENTS[3]?.brief ?? { category: "fitness", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "sample",
      }),
    );
    assert.equal(fitnessDash.includes("Пример для клиента «Фитнес»"), true);
    assert.equal(fitnessDash.includes("Источник: повторный."), true);
    assert.equal(fitnessDash.includes("Проверить один канал"), true);
    assert.equal(fitnessDash.includes(">Авито<"), false);
    assert.equal(opened.includes("10 000 ₽"), true);
    assert.match(opened, /6–34/);
    const scored = renderDocument(
      "/report",
      briefSource({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "sample",
        usefulness: 4,
      }),
    );
    assert.equal(scored.includes('aria-pressed="true">4'), true);
    assert.equal(scored.includes("10 000 ₽"), true);
    assert.match(scored, /6–34/);
    const profile = renderDocument(
      "/profile",
      briefSource({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        usefulness: 4,
      }),
    );
    assert.equal(profile.includes("4 из 5"), true);
    assert.equal(dash.includes('href="/report#plan"'), true);
    const own = renderDocument(
      "/dashboard",
      briefSource({
        brief: { category: "clinic", monthlyBudgetRub: 3_000, horizonWeeks: 8 },
        scenarioId: "do_not_spend",
      }),
    );
    assert.equal(own.includes('aria-label="Онбординг"'), false);
    const clinicDash = renderDocument(
      "/dashboard",
      briefSource({
        brief: { category: "clinic", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "sample",
      }),
    );
    assert.equal(clinicDash.includes('href="/content#draft"'), true);
    assert.equal(clinicDash.includes("Текст объявления для медуслуг"), true);
  });

  it("opens every former section", () => {
    for (const route of APP_ROUTES) {
      const html = renderDocument(route.path);
      assert.equal(html.includes(`>${route.label}<`), true, route.path);
      assert.equal(html.includes("<h1>"), true, route.path);
    }
  });

  it("walks the owner corridor without the thirteen-section menu", () => {
    const landing = renderDocument("/");
    assert.equal(landing.includes('href="/start"'), true);
    assert.equal(landing.includes('id="open-sample"'), true);
    const start = renderDocument("/start");
    assert.equal(start.includes('class="sidebar"'), false);
    assert.equal(start.includes("Дашборд"), false);
    assert.equal(start.includes('aria-label="Путь собственника"'), true);
    assert.equal(start.includes("Кто вы"), true);
    assert.equal(start.includes('name="siteUrl"'), true);
    assert.equal(start.includes('name="priceGroup"'), true);
    assert.equal(start.includes('name="city"'), true);
    assert.equal(start.includes('name="currentSpendRub"'), true);
    assert.equal(start.includes('name="cabinetPriceRub"'), true);
    assert.equal(start.includes("Москва"), true);
    const now = renderDocument("/now");
    assert.equal(now.includes("Что сейчас"), true);
    assert.equal(now.includes("не названо"), true);
    assert.equal(now.includes("Чужих ставок"), true);
    assert.equal(now.includes("2ГИС"), true);
    assert.equal(now.includes("CPL"), false);
    assert.equal(now.includes("Адреса нет"), true);
    assert.equal(now.includes("Соседей вы не назвали"), true);
    assert.equal(now.includes('name="neighborName0"'), true);
    assert.equal(now.includes("Ставку и бюджет соседа не знаем"), false);
    const moves = renderDocument("/moves");
    assert.equal(moves.includes("Осторожно"), true);
    assert.equal(moves.includes("Обычно"), true);
    assert.equal(moves.includes("Смелее"), true);
    assert.match(moves, /10 000 ₽/);
    assert.match(moves, /6–34/);
    assert.equal(moves.includes("Больший расход ядро не считает"), true);
    assert.equal(moves.includes("Заработано"), false);
    assert.equal(moves.includes('data-kind="assumption"') || moves.includes('data-kind="benchmark"') || moves.includes('data-kind="rule"'), true);
    assert.equal(moves.includes("Допущение") || moves.includes("Бенчмарк") || moves.includes("Правило"), true);
    assert.equal(moves.includes("ROMI"), false);
    const plan = renderDocument("/plan");
    assert.equal(plan.includes("Запустить только «2ГИС»"), true);
    assert.equal(plan.includes("Сами"), true);
    assert.equal(plan.includes("Подрядчику"), true);
    assert.equal(plan.includes("Записать"), true);
    assert.equal(plan.includes("заполните чеклист"), false);
    assert.equal(plan.includes("CPL"), false);
    assert.equal(plan.includes("Черновик"), true);
    assert.equal(plan.includes("Насколько этот план полезен?"), true);
    const week = renderDocument("/week");
    assert.equal(week.includes("Карточка на картах заполнена"), true);
    assert.equal(week.includes('name="weekCalls"'), true);
    assert.equal(week.includes("Запуск после трёх галочек"), true);
    assert.equal(week.includes("Что внести, чтобы в следующий раз"), false);
    assert.equal(week.includes("Расход и звонки за неделю пока не записаны"), true);
    const recordedWeek = renderDocument(
      "/week",
      briefSource({
        brief: {
          category: "optics",
          monthlyBudgetRub: 100_000,
          horizonWeeks: 8,
          weekCounts: [{ channel: "twogis", spendRub: 2_000, calls: 8 }],
        },
        scenarioId: "test_one_channel",
        origin: "brief",
      }),
    );
    assert.equal(recordedWeek.includes("в пределах потолка"), true);
    assert.equal(recordedWeek.includes("звонков"), true);
    assert.equal(recordedWeek.includes("ROMI"), false);
    assert.equal(recordedWeek.includes("data-drop-week"), true);
    const moscowStart = renderDocument(
      "/start",
      briefSource({
        brief: {
          category: "optics",
          monthlyBudgetRub: 100_000,
          horizonWeeks: 8,
          twogis: { city: "moscow", priceGroup: 5 },
          currentChannels: [{ channel: "twogis", monthlySpendRub: 12_000 }],
          mapsCabinet: { priceRub: 11_400, termDays: 90 },
        },
        scenarioId: "test_one_channel",
        origin: "brief",
      }),
    );
    assert.equal(moscowStart.includes('value="12000"'), true);
    assert.equal(moscowStart.includes('value="11400"'), true);
    assert.equal(moscowStart.includes('value="5" selected'), true);
    assert.equal(moscowStart.includes('value="moscow" selected'), true);
    const card = renderDocument(
      "/now",
      briefSource({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "brief",
        siteUrl: "https://2gis.ru/moscow/firm/1",
      }),
    );
    assert.equal(card.includes("Адрес похож на карточку 2ГИС"), true);
    assert.equal(card.includes("Страницу мы не открывали"), true);
    const site = renderDocument(
      "/now",
      briefSource({
        brief: { category: "optics", monthlyBudgetRub: 80_000, horizonWeeks: 6 },
        scenarioId: "test_one_channel",
        origin: "brief",
        siteUrl: "https://example.test/optics",
      }),
    );
    assert.equal(site.includes("Категорию, бюджет и срок по адресу не угадываем"), true);
    assert.equal(site.includes("Оптика"), true);
    const readyWeek = renderDocument(
      "/week",
      briefSource({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "brief",
        ready: { card: true, phone: true, callLog: true },
      }),
    );
    assert.equal(readyWeek.includes("Можно запускать"), true);
    const careful = renderDocument(
      "/moves",
      briefSource({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "do_not_spend",
        origin: "brief",
      }),
    );
    assert.equal(careful.includes("Этот ход выбран"), true);
    assert.equal(careful.includes("Потолок потерь 0 ₽"), true);
    const pictured = decodeSession(
      encodeSession({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        siteUrl: "https://example.test/optics",
        picture: { ads: "yes" },
      }),
    );
    assert.equal(pictured?.siteUrl, "https://example.test/optics");
    assert.equal(pictured?.picture?.ads, "yes");
    assert.equal(pictured?.picture?.maps, undefined);
    const blankPicture = decodeSession(
      JSON.stringify({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        picture: { maps: "maybe" },
      }),
    );
    assert.equal(blankPicture?.picture, undefined);
    const shop = renderDocument("/shop/now");
    assert.equal(shop.includes('class="sidebar"'), false);
    assert.equal(shop.includes("Пустая комиссия остаётся пустой"), true);
    assert.equal(shop.includes("170 ₽"), true);
    assert.equal(shop.includes("ROMI"), false);
    assert.equal(shop.includes('id="shop-export-paste"'), true);
    assert.equal(shop.includes("Остаток из файла не считается"), true);
    const shopMoves = renderDocument("/shop/moves");
    assert.equal(shopMoves.includes("Оставляем названную ставку"), true);
    assert.equal(shopMoves.includes("Чужих ставок и новой выручки здесь нет"), true);
    assert.equal(shopMoves.includes("Факт"), true);
    assert.equal(shopMoves.includes("Правило"), true);
    assert.equal(shopMoves.includes("ROMI"), false);
    const shopNowMore = renderDocument("/shop/now", undefined, {
      brief: {
        marketplace: "wildberries",
        monthlyBudgetRub: 80_000,
        horizonWeeks: 8,
        sku: { name: "Кружка", priceRub: 1_000, commissionRub: 250, logisticsRub: 80, costRub: 300, promoRub: 200 },
        moreSkus: [{ name: "Тарелка", priceRub: 800, commissionRub: 200, logisticsRub: 70, costRub: 250, promoRub: 100 }],
        ownSite: { name: "Свой сайт", priceRub: 1_000, commissionRub: 30, logisticsRub: 90, costRub: 300, promoRub: 50 },
      },
      scenarioId: "keep_promo",
      origin: "brief",
    });
    assert.equal(shopNowMore.includes("Тарелка"), true);
    assert.equal(shopNowMore.includes("180 ₽"), true);
    assert.equal(shopNowMore.includes("530 ₽"), true);
    const shopPlan = renderDocument("/shop/plan");
    assert.equal(shopPlan.includes("Кружка"), true);
    assert.equal(shopPlan.includes("Комиссия 250 ₽"), true);
    assert.equal(shopPlan.includes("Черновик"), true);
    assert.equal(shopPlan.includes("Описание, фото и чужие цены черновик не дописывает"), true);
    const shopWeek = renderDocument("/shop/week");
    assert.equal(shopWeek.includes('href="/skills?from=shop"'), true);
    assert.equal(shopWeek.includes("Заказы, комиссия и продвижение за неделю пока не записаны"), true);
    const recordedShopWeek = renderDocument("/shop/week", undefined, {
      brief: {
        marketplace: "wildberries",
        monthlyBudgetRub: 80_000,
        horizonWeeks: 8,
        sku: { name: "Кружка", priceRub: 1_000, commissionRub: 250, logisticsRub: 80, costRub: 300, promoRub: 200 },
        weekCounts: [{ orders: 12, commissionRub: 3_000, promoRub: 2_400 }],
      },
      scenarioId: "keep_promo",
      origin: "brief",
      ready: { skuCard: true, cabinet: true, orderLog: true },
    });
    assert.equal(recordedShopWeek.includes("Названное продвижение с продажи 200 ₽"), true);
    assert.equal(recordedShopWeek.includes("Остаток с продажи остаётся 170 ₽"), true);
    assert.equal(recordedShopWeek.includes("Названную ставку оставляем"), true);
    assert.equal(recordedShopWeek.includes("ROMI"), false);
    assert.equal(recordedShopWeek.includes("data-drop-week"), true);
    const pastedShop = renderDocument("/shop/now", undefined, {
      brief: {
        marketplace: "ozon",
        monthlyBudgetRub: 80_000,
        horizonWeeks: 8,
        sku: { name: "Кружка", priceRub: 1_000, commissionRub: 250, logisticsRub: 80, costRub: 300, promoRub: 200 },
      },
      scenarioId: "keep_promo",
      origin: "brief",
      exportText: "заказы,12",
    });
    assert.equal(pastedShop.includes("заказы,12"), true);
    assert.equal(pastedShop.includes("Источник · Ozon"), true);
    assert.equal(pastedShop.includes("170 ₽"), true);
    assert.equal(decodeMarket(JSON.stringify({ brief: { marketplace: "ozon", monthlyBudgetRub: 40_000, horizonWeeks: 6 }, scenarioId: "do_not_promote", exportText: "  заказы,4  " }))?.exportText, "заказы,4");
    assert.equal(decodeMarket(JSON.stringify({ brief: { marketplace: "ozon", monthlyBudgetRub: 40_000, horizonWeeks: 6 }, scenarioId: "do_not_promote", exportTexts: [{ text: "заказы,4", marketplace: "ozon" }, { text: "заказы,8", marketplace: "ozon" }] }))?.exportTexts?.length, 2);
    assert.equal(decodeMarket(JSON.stringify({ brief: { marketplace: "ozon", monthlyBudgetRub: 40_000, horizonWeeks: 6 }, scenarioId: "do_not_promote", exportText: "   " }))?.exportText, undefined);
    const blankMarket = renderDocument("/shop/moves", undefined, {
      brief: { marketplace: "ozon", monthlyBudgetRub: 40_000, horizonWeeks: 6, sku: { name: "Набор", priceRub: 900 } },
      scenarioId: "do_not_promote",
      origin: "brief",
    });
    assert.equal(blankMarket.includes("Остаток не назван"), true);
    assert.equal(blankMarket.includes("среднюю комиссию не подставляем"), true);
    const deal = renderDocument("/deal/moves");
    assert.equal(deal.includes("циклом не считается"), true);
    assert.equal(deal.includes("20 000 ₽"), true);
    assert.equal(deal.includes("сделки не названы"), true);
    assert.equal(deal.includes("Факт") || deal.includes("Правило"), true);
    const dealNow = renderDocument("/deal/now");
    assert.equal(dealNow.includes("не названо"), true);
    assert.equal(dealNow.includes('id="deal-export-paste"'), true);
    assert.equal(dealNow.includes("Стоимость до сделки не считаем"), true);
    const pastedDeal = renderDocument("/deal/now", undefined, undefined, {
      brief: { monthlyBudgetRub: 80_000, horizonWeeks: 8 },
      scenarioId: "test_one_channel",
      origin: "brief",
      exportTexts: ["заявки,4", "заявки,2"],
    });
    assert.equal(pastedDeal.includes("заявки,4"), true);
    assert.equal(pastedDeal.includes("заявки,2"), true);
    assert.equal((pastedDeal.match(/Источник · CRM или таблица/g) ?? []).length, 2);
    assert.equal(pastedDeal.includes("data-drop-export"), true);
    assert.equal(pastedDeal.includes("Сделки из файла не считаются"), true);
    assert.equal(decodeDeal(JSON.stringify({ brief: { monthlyBudgetRub: 80_000, horizonWeeks: 8 }, scenarioId: "test_one_channel", exportText: "  заявки,4  " }))?.exportText, "заявки,4");
    assert.equal(
      decodeDeal(
        JSON.stringify({
          brief: { monthlyBudgetRub: 80_000, horizonWeeks: 8 },
          scenarioId: "test_one_channel",
          exportTexts: ["заявки,4", "заявки,2"],
        }),
      )?.exportTexts?.length,
      2,
    );
    const dealPlan = renderDocument("/deal/plan");
    assert.equal(dealPlan.includes("Черновик"), true);
    assert.equal(dealPlan.includes("Текст объявления и обещание сделки черновик не дописывает"), true);
    const dealWeek = renderDocument("/deal/week");
    assert.equal(dealWeek.includes('href="/skills?from=deal"'), true);
    assert.equal(dealWeek.includes("Расход, заявки и разговоры за неделю пока не записаны"), true);
    const recordedDealWeek = renderDocument("/deal/week", undefined, undefined, {
      brief: {
        monthlyBudgetRub: 80_000,
        horizonWeeks: 8,
        dealCycleWeeks: 12,
        testSpendRub: 20_000,
        weekCounts: [{ spendRub: 5_000, inquiries: 3, talks: 2 }],
      },
      scenarioId: "test_one_channel",
      origin: "brief",
      ready: { form: true, manager: true, inquiryLog: true },
    });
    assert.equal(recordedDealWeek.includes("Одна неделя циклом сделки не считается"), true);
    assert.equal(recordedDealWeek.includes("Проверку продолжаем"), true);
    assert.equal(recordedDealWeek.includes("data-drop-week"), true);
    const namedDealCost = renderDocument("/deal/now", undefined, undefined, {
      brief: { monthlyBudgetRub: 80_000, horizonWeeks: 8, currentSpendRub: 15_000, currentInquiries: 5, currentDeals: 1 },
      scenarioId: "hold",
      origin: "brief",
    });
    assert.equal(namedDealCost.includes("15 000 ₽"), true);
    const home = renderDocument("/");
    assert.equal(home.includes('href="/shop/start"'), true);
    assert.equal(home.includes('href="/deal/start"'), true);
    const named = renderDocument(
      "/now",
      briefSource({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "brief",
        neighbors: [
          { name: "Оптика рядом", siteUrl: "https://2gis.ru/moscow/firm/2" },
          { name: "Без адреса" },
        ],
      }),
    );
    assert.equal(named.includes("Оптика рядом"), true);
    assert.equal(named.includes("Адрес похож на карточку 2ГИС"), true);
    assert.equal(named.includes("Без адреса"), true);
    assert.equal(named.includes("Адрес не назван"), true);
    assert.equal(named.includes("Ставку и бюджет соседа не знаем"), true);
    assert.equal(named.includes("Соседей вы не назвали"), false);
    const corridorMoves = renderDocument("/moves");
    assert.equal(corridorMoves.includes("Считаем звонки. Выручку не обещаем."), true);
    assert.equal(corridorMoves.includes("Объяснение"), true);
    const corridorWeek = renderDocument("/week");
    assert.equal(corridorWeek.includes('id="export-paste"'), true);
    assert.equal(corridorWeek.includes("Яндекс Метрик"), true);
    assert.equal(corridorWeek.includes('href="/skills?from=corridor"'), true);
    const pastedWeek = renderDocument(
      "/week",
      briefSource({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "brief",
        exportText: "визиты,12",
      }),
    );
    assert.equal(pastedWeek.includes("визиты,12"), true);
    assert.equal(pastedWeek.includes("Источник · Яндекс Метрика"), true);
    const pastedHistory = renderDocument(
      "/week",
      briefSource({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        origin: "brief",
        exportTexts: ["визиты,12", "визиты,8"],
      }),
    );
    assert.equal(pastedHistory.includes("визиты,12"), true);
    assert.equal(pastedHistory.includes("визиты,8"), true);
    assert.equal((pastedHistory.match(/Источник · Яндекс Метрика/g) ?? []).length, 2);
    assert.equal(pastedHistory.includes("data-drop-export"), true);
    assert.match(
      renderDocument(
        "/moves",
        briefSource({
          brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
          scenarioId: "test_one_channel",
          origin: "brief",
          exportText: "визиты,12",
        }),
      ),
      /6–34/,
    );
    const shopPlanCopy = renderDocument("/shop/plan");
    assert.equal(shopPlanCopy.includes("Скопировать текст"), true);
    assert.equal(shopPlanCopy.includes("Насколько этот план полезен?"), true);
    const shopMovesMore = renderDocument("/shop/moves", undefined, {
      brief: {
        marketplace: "wildberries",
        monthlyBudgetRub: 80_000,
        horizonWeeks: 8,
        sku: { name: "Кружка", priceRub: 1_000, commissionRub: 250, logisticsRub: 80, costRub: 300, promoRub: 200 },
        moreSkus: [{ name: "Тарелка", priceRub: 800, commissionRub: 200, logisticsRub: 70, costRub: 250, promoRub: 100 }],
        otherPlace: {
          marketplace: "ozon",
          sku: { name: "Кружка", priceRub: 1_000, commissionRub: 300, logisticsRub: 90, costRub: 300, promoRub: 150 },
        },
      },
      scenarioId: "keep_promo",
      origin: "brief",
    });
    assert.equal(shopMovesMore.includes("Тарелка"), true);
    assert.equal(shopMovesMore.includes("Оставить текущее продвижение"), true);
    assert.equal(shopMovesMore.includes("180 ₽"), true);
    const shopNowOther = renderDocument("/shop/now", undefined, {
      brief: {
        marketplace: "wildberries",
        monthlyBudgetRub: 80_000,
        horizonWeeks: 8,
        sku: { name: "Кружка", priceRub: 1_000, commissionRub: 250, logisticsRub: 80, costRub: 300, promoRub: 200 },
        otherPlace: {
          marketplace: "ozon",
          sku: { name: "Кружка", priceRub: 1_000, commissionRub: 300, logisticsRub: 90, costRub: 300, promoRub: 150 },
        },
      },
      scenarioId: "keep_promo",
      origin: "brief",
      exportTexts: [
        { text: "заказы,12", marketplace: "wildberries" },
        { text: "заказы,4", marketplace: "ozon" },
      ],
    });
    assert.equal(shopNowOther.includes("160 ₽"), true);
    assert.equal(shopNowOther.includes("заказы,12"), true);
    assert.equal(shopNowOther.includes("заказы,4"), true);
    assert.equal(shopNowOther.includes("Источник · Ozon"), true);
    assert.equal(shopNowOther.includes("data-drop-export"), true);
    const shopPlanMore = renderDocument("/shop/plan", undefined, {
      brief: {
        marketplace: "wildberries",
        monthlyBudgetRub: 80_000,
        horizonWeeks: 8,
        sku: { name: "Кружка", priceRub: 1_000, commissionRub: 250, logisticsRub: 80, costRub: 300, promoRub: 200 },
        moreSkus: [{ name: "Тарелка", priceRub: 800, commissionRub: 200, logisticsRub: 70, costRub: 250, promoRub: 100 }],
      },
      scenarioId: "keep_promo",
      origin: "brief",
    });
    assert.equal(shopPlanMore.includes("Тарелка"), true);
    assert.equal((shopPlanMore.match(/Черновик/g) ?? []).length >= 2, true);
    const dealPlanCopy = renderDocument("/deal/plan");
    assert.equal(dealPlanCopy.includes("Скопировать текст"), true);
    assert.equal(dealPlanCopy.includes("Насколько этот план полезен?"), true);
    const dealNowManager = renderDocument("/deal/now", undefined, undefined, {
      brief: { monthlyBudgetRub: 80_000, horizonWeeks: 8, managerName: "Анна" },
      scenarioId: "test_one_channel",
      origin: "brief",
    });
    assert.equal(dealNowManager.includes("Анна"), true);
    assert.equal(dealNowManager.includes('name="managerName"'), true);
    const dealWeekTaken = renderDocument("/deal/week", undefined, undefined, {
      brief: {
        monthlyBudgetRub: 80_000,
        horizonWeeks: 8,
        weekCounts: [{ inquiries: 4, taken: 2 }],
      },
      scenarioId: "test_one_channel",
      origin: "brief",
    });
    assert.equal(dealWeekTaken.includes('name="taken"'), true);
    assert.equal(dealWeekTaken.includes("до менеджера: 2"), true);
    assert.equal(dealWeekTaken.includes("Сделку из этого числа не считаем"), true);
    const keptNeighbors = decodeSession(
      encodeSession({
        brief: { category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 },
        scenarioId: "test_one_channel",
        neighbors: [
          { name: "  Оптика рядом  ", siteUrl: " https://2gis.ru/moscow/firm/2 " },
          { name: "   ", siteUrl: "https://example.test/skip" },
          { name: "Второй" },
          { name: "Третий" },
          { name: "Четвёртый" },
        ],
      }),
    );
    assert.deepEqual(keptNeighbors?.neighbors, [
      { name: "Оптика рядом", siteUrl: "https://2gis.ru/moscow/firm/2" },
      { name: "Второй" },
      { name: "Третий" },
    ]);
  });
});
