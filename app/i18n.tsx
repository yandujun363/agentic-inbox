// Lightweight i18n for the treehole read-only frontend.
// No external dependency: a tiny dictionary + React context is enough here.

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";

export type Locale = "en" | "zh";

const STORAGE_KEY = "treehole.locale";

type Dict = Record<string, string>;

const en: Dict = {
	"app.title": "Treehole Mailbox",

	"common.loading": "Loading…",
	"common.retry": "Retry",
	"common.close": "Close",
	"common.cancel": "Cancel",
	"common.back": "Back",
	"common.search": "Search",
	"common.refresh": "Refresh",
	"common.refreshing": "Refreshing…",
	"common.delete": "Delete",
	"common.unknownSender": "Unknown sender",

	"header.searchAria": "Search emails",
	"header.searchPlaceholder": "Search subject, sender or body…",
	"header.toggleSidebar": "Toggle sidebar",
	"header.obs": "OBS header view",
	"header.language": "Switch language",
	"header.clearSearch": "Clear search",

	"sidebar.mailboxes": "Mailboxes",
	"sidebar.all": "All submissions",
	"sidebar.categories": "Categories",
	"sidebar.uncategorized": "Uncategorized",
	"sidebar.unread": "{{count}} unread",

	"home.title": "Mailboxes",
	"home.subtitle": "Read-only treehole inbox",
	"home.enter": "Open inbox",
	"home.empty": "No mailbox is configured.",
	"home.loading": "Loading mailboxes…",
	"home.obs": "Open OBS header view",

	"list.titleFallback": "Submissions",
	"list.countOne": "{{count}} email",
	"list.countMany": "{{count}} emails",
	"list.emptyAllTitle": "No submissions yet",
	"list.emptyAllDescription": "New submissions will appear here.",
	"list.emptyCategoryTitle": "No emails in this category",
	"list.emptyCategoryDescription":
		"Submissions addressed to this category will appear here.",
	"list.markRead": "Mark as read",
	"list.markUnread": "Mark as unread",
	"list.starAria": "Star",
	"list.unstarAria": "Unstar",
	"list.deleteAria": "Delete",
	"list.deleteConfirm": "Delete this email?",
	"list.folderFallback": "Inbox",
	"list.noSubject": "(no subject)",

	"panel.back": "Back to list",
	"panel.star": "Star",
	"panel.unstar": "Unstar",
	"panel.markRead": "Mark as read",
	"panel.markUnread": "Mark as unread",
	"panel.viewSource": "View source headers",
	"panel.delete": "Delete",
	"panel.close": "Close",
	"panel.to": "To: {{recipient}}",
	"panel.sourceTitle": "Email source headers",
	"panel.sourceTitleWithSubject": "Email source headers — {{subject}}",
	"panel.noHeaders": "No header data available.",
	"panel.downloadOriginal": "Download original",
	"panel.deleteConfirm": "Delete this email?",

	"attachments.headingOne": "{{count}} attachment",
	"attachments.headingMany": "{{count}} attachments",

	"search.title": "Search results",
	"search.back": "Back to inbox",
	"search.countOne": "{{count}} result for \"{{query}}\"",
	"search.countMany": "{{count}} results for \"{{query}}\"",
	"search.noQuery": "Enter a keyword to search.",
	"search.emptyTitle": "No results found",
	"search.emptyDescription":
		"Nothing matched \"{{query}}\". Try different keywords.",

	"obs.title": "Treehole submissions",
	"obs.brand": "TREEHOLE",
	"obs.latest": "Latest submission",
	"obs.waiting": "Waiting for the first submission…",
	"obs.from": "From",
	"obs.to": "To",
	"obs.subject": "Subject",
	"obs.date": "Date",
	"obs.messageId": "Message-ID",
	"obs.category": "Category",
	"obs.receivedAt": "Received",
	"obs.rawHeaders": "Raw headers",
	"obs.autoRefresh": "Auto-refreshing every {{seconds}}s",
	"obs.noHeaders": "No headers available.",
	"obs.loading": "Loading…",
	"obs.backToInbox": "Open in mailbox",
	"obs.uncategorized": "Uncategorized",

	"error.title": "Something went wrong",
	"error.description": "An unexpected error occurred. Please try again.",
	"error.pageNotFoundTitle": "Page not found",
	"error.pageNotFoundDescription":
		"The page you're looking for doesn't exist or has been moved.",
	"error.http": "Error {{status}}",
	"error.home": "Go home",

	"notFound.title": "404 — Page not found",
	"notFound.description": "The page you're looking for doesn't exist.",
	"notFound.home": "Go home",
};

const zh: Dict = {
	"app.title": "树洞邮箱",

	"common.loading": "加载中…",
	"common.retry": "重试",
	"common.close": "关闭",
	"common.cancel": "取消",
	"common.back": "返回",
	"common.search": "搜索",
	"common.refresh": "刷新",
	"common.refreshing": "刷新中…",
	"common.delete": "删除",
	"common.unknownSender": "未知发件人",

	"header.searchAria": "搜索邮件",
	"header.searchPlaceholder": "搜索主题、发件人或正文…",
	"header.toggleSidebar": "切换侧边栏",
	"header.obs": "OBS 头信息视图",
	"header.language": "切换语言",
	"header.clearSearch": "清除搜索",

	"sidebar.mailboxes": "邮箱",
	"sidebar.all": "全部投稿",
	"sidebar.categories": "分类",
	"sidebar.uncategorized": "未分类",
	"sidebar.unread": "{{count}} 未读",

	"home.title": "邮箱",
	"home.subtitle": "只读树洞收件箱",
	"home.enter": "进入收件箱",
	"home.empty": "尚未配置邮箱。",
	"home.loading": "正在加载邮箱…",
	"home.obs": "打开 OBS 头信息视图",

	"list.titleFallback": "投稿",
	"list.countOne": "{{count}} 封",
	"list.countMany": "{{count}} 封",
	"list.emptyAllTitle": "还没有投稿",
	"list.emptyAllDescription": "新投稿会显示在这里。",
	"list.emptyCategoryTitle": "这个分类下还没有邮件",
	"list.emptyCategoryDescription": "投到该分类的投稿会显示在这里。",
	"list.markRead": "标为已读",
	"list.markUnread": "标为未读",
	"list.starAria": "加星标",
	"list.unstarAria": "取消星标",
	"list.deleteAria": "删除",
	"list.deleteConfirm": "确定删除这封邮件吗？",
	"list.folderFallback": "收件箱",
	"list.noSubject": "（无主题）",

	"panel.back": "返回列表",
	"panel.star": "加星标",
	"panel.unstar": "取消星标",
	"panel.markRead": "标为已读",
	"panel.markUnread": "标为未读",
	"panel.viewSource": "查看邮件头",
	"panel.delete": "删除",
	"panel.close": "关闭",
	"panel.to": "收件人：{{recipient}}",
	"panel.sourceTitle": "邮件头信息",
	"panel.sourceTitleWithSubject": "邮件头信息 — {{subject}}",
	"panel.noHeaders": "没有可用的头信息。",
	"panel.downloadOriginal": "下载原文件",
	"panel.deleteConfirm": "确定删除这封邮件吗？",

	"attachments.headingOne": "{{count}} 个附件",
	"attachments.headingMany": "{{count}} 个附件",

	"search.title": "搜索结果",
	"search.back": "返回收件箱",
	"search.countOne": "找到 {{count}} 条与“{{query}}”相关的结果",
	"search.countMany": "找到 {{count}} 条与“{{query}}”相关的结果",
	"search.noQuery": "输入关键词开始搜索。",
	"search.emptyTitle": "没有找到结果",
	"search.emptyDescription": "没有匹配“{{query}}”的结果，换个关键词试试。",

	"obs.title": "树洞投稿",
	"obs.brand": "树洞",
	"obs.latest": "最新投稿",
	"obs.waiting": "等待第一封投稿…",
	"obs.from": "发件人",
	"obs.to": "收件人",
	"obs.subject": "主题",
	"obs.date": "时间",
	"obs.messageId": "Message-ID",
	"obs.category": "分类",
	"obs.receivedAt": "收件时间",
	"obs.rawHeaders": "原始邮件头",
	"obs.autoRefresh": "每 {{seconds}} 秒自动刷新",
	"obs.noHeaders": "没有可用的头信息。",
	"obs.loading": "加载中…",
	"obs.backToInbox": "在邮箱中打开",
	"obs.uncategorized": "未分类",

	"error.title": "出错了",
	"error.description": "发生了意外错误，请重试。",
	"error.pageNotFoundTitle": "页面不存在",
	"error.pageNotFoundDescription": "你要找的页面不存在或已被移动。",
	"error.http": "错误 {{status}}",
	"error.home": "返回首页",

	"notFound.title": "404 — 页面不存在",
	"notFound.description": "你要找的页面不存在。",
	"notFound.home": "返回首页",
};

const dictionaries: Record<Locale, Dict> = { en, zh };

interface I18nContextValue {
	locale: Locale;
	setLocale: (locale: Locale) => void;
	toggleLocale: () => void;
	t: (key: string, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function detectLocale(): Locale {
	if (typeof window === "undefined") return "en";
	try {
		const saved = window.localStorage.getItem(STORAGE_KEY);
		if (saved === "en" || saved === "zh") return saved;
	} catch {
		// localStorage can be unavailable in privacy modes.
	}
	return navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
	const [locale, setLocaleState] = useState<Locale>(detectLocale);

	useEffect(() => {
		document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
		document.title = dictionaries[locale]["app.title"] ?? "Treehole Mailbox";
		try {
			window.localStorage.setItem(STORAGE_KEY, locale);
		} catch {
			// ignore
		}
	}, [locale]);

	const setLocale = useCallback((next: Locale) => setLocaleState(next), []);
	const toggleLocale = useCallback(
		() => setLocaleState((current) => (current === "zh" ? "en" : "zh")),
		[],
	);

	const t = useCallback(
		(key: string, vars?: Record<string, string | number>) => {
			const template =
				dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
			if (!vars) return template;
			return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
				String(vars[name] ?? ""),
			);
		},
		[locale],
	);

	const value = useMemo(
		() => ({ locale, setLocale, toggleLocale, t }),
		[locale, setLocale, toggleLocale, t],
	);

	return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
	const context = useContext(I18nContext);
	if (!context) {
		throw new Error("useI18n must be used inside I18nProvider");
	}
	return context;
}
