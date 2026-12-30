// Copyright (c) 2026 Cloudflare, Inc.
// Licensed under the Apache 2.0 license found in the LICENSE file or at:
//     https://opensource.org/licenses/Apache-2.0

// OBS browser-source view: a chrome-free card showing the latest (or a
// specific) submission's mail headers. Add ?refresh=10 to change the poll
// interval in seconds. The page background is transparent via body.obs-mode.

import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import {
	Link as RouterLink,
	useParams,
	useSearchParams,
} from "react-router";
import { INBOX } from "shared/folders";
import { useI18n } from "~/i18n";
import { formatDetailDate } from "~/lib/utils";
import { useMailboxes } from "~/queries/mailboxes";
import api from "~/services/api";
import type { Email, EmailHeadersResponse } from "~/types";

function extractEmails(data: unknown): Email[] {
	if (Array.isArray(data)) return data as Email[];
	if (data && typeof data === "object" && "emails" in data) {
		return ((data as { emails?: Email[] }).emails ?? []) as Email[];
	}
	return [];
}

function HeaderRow({ label, value }: { label: string; value: string }) {
	return (
		<>
			<dt className="text-xs font-medium uppercase tracking-wider text-slate-500 md:pt-0.5">
				{label}
			</dt>
			<dd className="text-sm text-slate-100 break-words font-mono">
				{value}
			</dd>
		</>
	);
}

export default function ObsRoute() {
	const { emailId } = useParams<{ emailId?: string }>();
	const [searchParams] = useSearchParams();
	const { t } = useI18n();

	const refreshSeconds = Math.max(
		2,
		Math.min(60, Number(searchParams.get("refresh") || "5") || 5),
	);
	const refreshMs = refreshSeconds * 1000;

	const { data: mailboxes = [], isLoading: mailboxesLoading } = useMailboxes();
	const mailboxId = mailboxes[0]?.id;

	const latestQuery = useQuery<Email | null>({
		queryKey: ["obs", "latest", mailboxId],
		enabled: !!mailboxId && !emailId,
		refetchInterval: refreshMs,
		queryFn: async () => {
			const data = await api.listEmails(mailboxId!, {
				folder: INBOX,
				page: "1",
				limit: "1",
			});
			return extractEmails(data)[0] ?? null;
		},
	});

	const resolvedEmailId = emailId || latestQuery.data?.id;

	const headersQuery = useQuery<EmailHeadersResponse>({
		queryKey: ["obs", "headers", mailboxId, resolvedEmailId],
		enabled: !!mailboxId && !!resolvedEmailId,
		refetchInterval: refreshMs,
		queryFn: () => api.getEmailHeaders(mailboxId!, resolvedEmailId!),
	});

	useEffect(() => {
		document.documentElement.classList.add("obs-mode");
		document.body.classList.add("obs-mode");
		return () => {
			document.documentElement.classList.remove("obs-mode");
			document.body.classList.remove("obs-mode");
		};
	}, []);

	const loading =
		mailboxesLoading ||
		latestQuery.isLoading ||
		(headersQuery.isLoading && !headersQuery.data);
	const headers = headersQuery.data;

	const rawHeaders = headers
		? headers.header_lines?.length
			? headers.header_lines.map((line) => line.line).join("\n")
			: headers.headers
					.map(
						(header) =>
							`${header.originalKey || header.key}: ${header.value}`,
					)
					.join("\n")
		: "";

	const category = headers?.category || "uncategorized";
	const categoryLabel =
		category === "uncategorized" ? t("obs.uncategorized") : category;
	const receivedAt = headers?.received_at
		? new Date(headers.received_at).toLocaleString()
		: "—";

	return (
		<div className="min-h-screen w-full flex items-start justify-center p-4 md:p-8">
			<div className="w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-slate-950/90 text-slate-100 shadow-2xl">
				<div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
					<div className="flex items-center gap-3">
						<span className="rounded-md bg-emerald-400/15 px-2 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
							{t("obs.brand")}
						</span>
						<span className="text-sm text-slate-400">
							{emailId ? t("obs.title") : t("obs.latest")}
						</span>
					</div>
					<span className="text-xs text-slate-500">
						{t("obs.autoRefresh", { seconds: refreshSeconds })}
					</span>
				</div>

				<div className="px-6 py-6 md:px-10 md:py-8">
					{loading ? (
						<p className="py-16 text-center text-lg text-slate-400">
							{t("obs.loading")}
						</p>
					) : headers ? (
						<>
							<h1 className="text-2xl font-semibold text-white break-words md:text-3xl">
								{headers.subject || t("list.noSubject")}
							</h1>

							<dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-[9rem_1fr]">
								<HeaderRow
									label={t("obs.from")}
									value={headers.from || t("common.unknownSender")}
								/>
								<HeaderRow label={t("obs.to")} value={headers.to || "—"} />
								<HeaderRow
									label={t("obs.date")}
									value={formatDetailDate(headers.date) || "—"}
								/>
								<HeaderRow
									label={t("obs.messageId")}
									value={headers.message_id || "—"}
								/>
								<HeaderRow label={t("obs.category")} value={categoryLabel} />
								<HeaderRow label={t("obs.receivedAt")} value={receivedAt} />
							</dl>

							<details className="mt-8 rounded-lg border border-white/10 bg-white/5">
								<summary className="cursor-pointer select-none px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-300">
									{t("obs.rawHeaders")}
								</summary>
								<pre className="max-h-[45vh] overflow-auto whitespace-pre-wrap break-all px-4 pb-4 font-mono text-xs leading-5 text-slate-300">
									{rawHeaders || t("obs.noHeaders")}
								</pre>
							</details>

							<div className="mt-8">
								<RouterLink
									to={`/mailbox/${mailboxId}/emails/${encodeURIComponent(category)}`}
									className="inline-flex items-center rounded-md border border-white/15 px-3 py-1.5 text-sm text-slate-200 no-underline transition-colors hover:bg-white/10"
								>
									{t("obs.backToInbox")}
								</RouterLink>
							</div>
						</>
					) : (
						<p className="py-16 text-center text-lg text-slate-400">
							{t("obs.waiting")}
						</p>
					)}
				</div>
			</div>
		</div>
	);
}
