# The legal pages

The app shows them at `/privacy` and `/terms`. Their texts are in `apps/web/app/(app)/(pages)/privacy` and `terms`.
Both pages say that they are drafts until all of this is done:

1. Fill in every fact in `apps/web/lib/legal/site-details.ts`. The facts about accounts are needed only when users can sign in.
   If the institution has a data protection officer, add that person to the privacy page.
2. Compare the authority and the legal basis with the official text of Decree-Law No. 24 of 2026. They come from the summary of a law firm:
   https://kurdi.law/palestine-data-protection-law-2026/. By this summary, Article 20 asks for a data protection officer when somebody processes
   health data, and Article 24 has rules for sending data to other countries. Settle both before users can sign in, because saved tables can hold health data.
   Ask also whether the law needs a postal address. The pages show only a name and an email address.
3. Compare the privacy page with the app again. It describes the state of December 2026.
4. Let somebody with legal knowledge read both pages. Then set `IS_CHECKED_BY_LAWYER` to true.
