import type { ToolProse } from "./types";

export const prose: ToolProse = {
    slug: "ats-resume-checker",
    overview: [
        "When you apply through a company's careers page, your CV usually goes into an applicant tracking system before a recruiter sees it. The system does not look at the page. It pulls out the text layer of the PDF, in whatever order the file happens to store it, and tries to sort that text into a name, contact details, jobs, degrees and skills. A CV can look perfect on screen and still arrive as a jumble, or with whole sections missing.",
        "This checker shows you that raw text and runs eight checks against it. Each check stands for a problem that real parsers are known to have: a scanned PDF with no text at all, an email address that exists only as an icon, headings a parser does not recognise, a sidebar that gets read across the main column, dates written in two different styles, icon fonts that come out as garbage characters, letter-spaced headings that turn into single letters, and a CV that runs past two pages.",
        "There is deliberately no score out of 100. Workday, Greenhouse, Personio and the many smaller systems all parse differently, so a single number would claim a precision nobody has. A list of concrete findings, next to the text itself, lets you decide what matters for the jobs you are applying to.",
    ],
    formatsHeading: "What it checks and how",
    formats: [
        {
            name: "Readable text",
            detail: "Counts the words a parser can pull out of the file. Under 100 words means the PDF is almost certainly a scan or a picture of a page, and nothing else is checked, because there is nothing for an ATS to read.",
        },
        {
            name: "Contact details",
            detail: "Looks for an email address and a phone number in the plain text. Both often hide inside icons or link annotations that a parser never sees. A phone number is only a warning, an email address is a problem.",
        },
        {
            name: "Section headings",
            detail: "Looks for the standard headings for experience, education and skills in English, German, Bosnian, Spanish and French, such as Berufserfahrung, Obrazovanje or Compétences. Creative headings like \"Where I've been\" are the most common reason a parser files a whole job history under the wrong field.",
        },
        {
            name: "Layout",
            detail: "Measures where each line starts. When a noticeable share of lines begin in the right part of the page beside other text, the CV has a sidebar or a second column, which some parsers read straight across. Centred lines and dates aligned to the right margin do not count.",
        },
        {
            name: "Dates, symbols and spacing",
            detail: "Flags a mix of numeric dates and written-out months, characters from the private-use area of icon fonts, glyphs the PDF cannot map to text, and headings spaced so widely that they come out as separate letters.",
        },
        {
            name: "Length",
            detail: "Reports the page count. Three or more pages is a warning rather than an error, since academic CVs and some German applications are longer on purpose.",
        },
    ],
    privacy: [
        "The PDF is opened by pdf.js running in your browser tab. It is not uploaded to EngineCV or to any other service, and the checker makes no network request with its content.",
        "Nothing is stored. Leaving or reloading the page discards the file, the extracted text and the results.",
    ],
    limits: [
        "These are rules of thumb about how parsers behave, not a simulation of any particular ATS. A CV that passes every check can still be misread by one system, and a CV with a warning may be read correctly by another.",
        "The checker reads PDFs only. Word files are parsed differently, and a scan is reported as unreadable rather than run through text recognition, because most applicant tracking systems do not recognise text in images either.",
        "It does not judge what you wrote. Whether your experience matches a job description, or whether a bullet point is convincing, is a question for a person or for a job-description match, not for a parser check.",
        "Section headings are recognised in five languages. A heading in another language, or an unusual but sensible one, is reported as missing even when a human would understand it.",
        "Only the first ten pages are read, which is more than any CV needs. The page count still reflects the whole file.",
    ],
};
