import { Check } from "lucide-react";
import Image from "next/image";
import { StickyCta } from "@/components/site/sticky-cta";
import { course } from "@/content/pages";
import {
  ColorBar,
  Container,
  Eyebrow,
  heading,
  label,
  lead,
  prose,
  subheading,
} from "@/components/site/primitives";
import { Countdown } from "@/components/site/countdown";
import { TestimonialCarousel } from "@/components/site/testimonial-carousel";
import { EnrollButton, EnrollDialog } from "@/components/site/enroll";
import { getProgram } from "@/lib/programs";
import { Reveal } from "@/components/site/reveal";
import { site } from "@/lib/site-config";
import { pageMetadata } from "@/lib/metadata";
import { cn } from "@/lib/utils";
export const metadata = pageMetadata(
  course.title,
  course.description,
  "/fiction-course",
);
export default function Fiction() {
  const waitlist = getProgram("fiction-waitlist")!;
  return (
    <main id="main-content" className="bg-white">
      <section id="course-hero" className="ground-dark">
        <Container>
          <div className="pb-16 pt-14 md:pb-24 md:pt-20">
            <Eyebrow className="text-sunshine">{course.eyebrow}</Eyebrow>
            <h1 className="mt-7 max-w-5xl font-heading text-[2.5rem] leading-[1.04] tracking-[-0.03em] sm:text-[3.5rem] lg:text-[4.5rem]">
              {course.title}
            </h1>
            <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:items-end lg:gap-10">
              <div className="lg:col-span-5">
                <p className={cn(lead, "text-white/85")}>
                  {course.description}
                </p>
                <div className="mt-9">
                  <EnrollButton program="fiction-waitlist" variant="sunshine">
                    Join the Waitlist
                  </EnrollButton>
                  <p className="mt-4 font-sans text-[0.8125rem] text-white/70">
                    {course.priceNote}
                  </p>
                </div>
              </div>
              <Countdown className="lg:col-span-6 lg:col-start-7" />
            </div>
          </div>
        </Container>
        <ColorBar />
      </section>

      <Container>
        <section className="py-8 md:py-12">
          <div className="max-w-3xl space-y-4">
            {course.introduction.map((p) => (
              <p key={p} className={prose}>
                {p}
              </p>
            ))}
          </div>
          <p className="mt-8 max-w-3xl border-l-4 border-sunshine pl-5 font-heading text-[1.375rem] leading-tight tracking-[-0.015em] md:text-[1.625rem]">
            {course.nextStep}
          </p>
        </section>
      </Container>
      <Container>
        <section className="grid gap-12 border-t border-ink/20 py-10 md:py-14 lg:grid-cols-12 lg:gap-10">
          <Reveal className="lg:col-span-4">
            <div className="lg:sticky lg:top-10">
              <Eyebrow className="text-rust">The craft, in depth</Eyebrow>
              <h2 className={cn(heading, "mt-6")}>Course Modules</h2>
              <p className={cn(label, "mt-6 text-ink/60")}>
                {course.modulesNote}
              </p>
            </div>
          </Reveal>
          <ol className="grid gap-x-8 sm:grid-cols-2 lg:col-span-8">
            {course.modules.map((module, i) => (
              <li
                key={module}
                className="flex items-baseline gap-5 border-b border-ink/15 py-5"
              >
                <span className={cn(label, "w-6 shrink-0 text-rust")}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="font-serif text-xl leading-snug">{module}</span>
              </li>
            ))}
            <li className="mt-4 flex items-baseline gap-5 bg-lime px-5 py-5 sm:col-span-2 sm:px-6">
              <span className={cn(label, "w-6 shrink-0 text-ink")}>★</span>
              <span className="font-serif text-xl leading-snug">
                <strong className="font-semibold">{course.tryout.title}:</strong>{" "}
                {course.tryout.text}
              </span>
            </li>
          </ol>
        </section>
      </Container>

      <section className="bg-rust py-10 text-white md:py-14">
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-10">
          <h2 className={cn(heading, "lg:col-span-4")}>
            What You’ll Walk Away With
          </h2>
          <div className="space-y-8 lg:col-span-7 lg:col-start-6">
            {course.results.map((result, i) => (
              <Reveal key={result} delay={i * 0.08}>
                <p className="flex gap-6 border-t border-white/30 pt-8 font-serif text-[1.625rem] leading-[1.35] md:text-[2rem]">
                  <span className={cn(label, "mt-3 shrink-0 text-white/75")}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {result}
                </p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <Container>
        <section className="py-8 md:py-12">
          <h2 className={heading}>What You Can Do After Taking the Course</h2>
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            {course.outcomes.map((item) => (
              <li key={item} className="flex items-start gap-4 bg-paper p-6 font-serif text-xl leading-normal">
                <Check aria-hidden="true" className="mt-1 size-5 shrink-0 text-forest" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </Container>
      <section className="border-y border-ink/10 bg-white py-14 md:py-24">
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <Eyebrow className="text-rust">In their words</Eyebrow>
            <h2 className={cn(heading, "mt-6")}>{course.testimonialsTitle}</h2>
            <p className={cn(prose, "mt-6 text-ink/75")}>
              {course.testimonialsNote}
            </p>
          </div>
          <div className="min-w-0 lg:col-span-8">
            <TestimonialCarousel items={course.testimonials} />
          </div>
        </Container>
      </section>

      <Container>
        <section className="py-10 md:py-14">
          <h2 className={heading}>Course Details</h2>
          <dl className="mt-8 grid gap-px bg-ink/15 md:grid-cols-2 lg:grid-cols-3">
            {course.details.map((item, i) => (
              <div
                key={item.title}
                className={cn("bg-white py-8 md:p-8", i === 0 && "lg:col-span-2")}
              >
                <dt className={cn(label, "text-rust")}>{item.title}</dt>
                <dd className="mt-4 font-serif text-xl leading-snug">
                  {item.text}
                  {"note" in item && item.note && (
                    <span className="mt-3 block font-sans text-sm text-ink/70">
                      {item.note}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </Container>

      <section id="investment" className="scroll-mt-4 bg-paper py-10 md:py-14">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <Eyebrow className="text-rust">Your Investment</Eyebrow>
            <div className="mt-8 bg-white p-7 ring-1 ring-ink/10 sm:p-10">
              <p className="inline-block bg-sunshine px-3 py-1.5 font-sans text-[0.75rem] font-semibold uppercase tracking-[0.06em]">
                {course.savings}
              </p>
              <h2 className="sr-only">Prices</h2>
              {course.prices.map((price, i) => (
                <div
                  key={price.name}
                  className={cn(
                    i ? "mt-6 border-t border-ink/15 pt-6" : "mt-7",
                  )}
                >
                  <h3 className={cn(label, i ? "text-ink/60" : "text-rust")}>
                    {price.name}
                  </h3>
                  <p
                    className={cn(
                      "mt-3 font-heading leading-none tracking-[-0.03em]",
                      i
                        ? "text-[1.75rem] text-ink/70"
                        : "text-[3rem] sm:text-[3.75rem]",
                    )}
                  >
                    {price.naira}{" "}
                    <span className="text-ink/35">/</span> {price.usd}
                  </p>
                  <p className="mt-3 font-sans text-sm text-ink/70">
                    {price.applies}
                  </p>
                </div>
              ))}
              <div className="mt-8 border-t border-ink/15 pt-7">
                <h3 className={cn(label, "text-rust")}>
                  {course.deadlineTitle}
                </h3>
                <p className={cn(prose, "mt-3")}>{course.deadline}</p>
              </div>
              <div className="mt-8">
                <EnrollButton program="fiction-waitlist" variant="sunshine">
                  Join the Waitlist
                </EnrollButton>
              </div>
            </div>
          </div>
          <div className="lg:col-span-5 lg:col-start-8 lg:pt-16">
            <h3 className={subheading}>{course.perksTitle}</h3>
            <ul className="mt-8 space-y-4">
              {course.perks.map((perk, i) => (
                <li
                  key={perk}
                  className="flex gap-5 border-t border-ink/15 pt-5"
                >
                  <span className={cn(label, "mt-1.5 text-rust")}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="font-serif text-xl leading-snug">
                    {perk}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <Container>
        <section className="grid items-center gap-12 py-10 md:py-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <div className="relative aspect-[4/5] max-w-sm overflow-hidden bg-ink">
              <Image
                src={site.assets.sogCoach}
                alt="Esther Uzoamaka Okoloeze, course instructor"
                fill
                sizes="(max-width: 1024px) 384px, 33vw"
                className="object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <Eyebrow className="text-rust">Course Instructor</Eyebrow>
            <h2 className={cn(heading, "mt-6")}>{course.instructorName}</h2>
            <p className={cn(lead, "mt-7 text-ink/85")}>{course.instructor}</p>
          </div>
        </section>
      </Container>

      <section className="ground-dark py-10 md:py-14">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <h2 className={cn(label, "text-sunshine")}>
              How You&apos;ll Access the Course
            </h2>
            <p className={cn(lead, "mt-5 text-white/85")}>{course.access}</p>
            <h2 className={cn(heading, "mt-14")}>Join the Waitlist</h2>
            <div className="mt-8">
              <EnrollButton program="fiction-waitlist" variant="sunshine">
                Join the Waitlist
              </EnrollButton>
            </div>
          </div>
          <Countdown className="self-end lg:col-span-6" />
        </Container>
      </section>
      <StickyCta watch={["course-hero", "investment"]}>
        <Container className="flex items-center justify-between gap-3 py-3">
          <p className="font-sans text-sm">{course.title}</p>
          <EnrollButton
            program="fiction-waitlist"
            variant="sunshine"
            className="shrink-0 whitespace-nowrap gap-3 px-4"
          >
            Join the Waitlist
          </EnrollButton>
        </Container>
      </StickyCta>
      <EnrollDialog
        title={course.title}
        defaultOption="fiction-waitlist"
        options={[waitlist].map(({ id, name, price, period }) => ({
          id,
          name,
          price,
          period,
        }))}
      />
    </main>
  );
}
