import { FeatureGrid } from '@/features/home/components/FeatureGrid'
import { Hero } from '@/features/home/components/Hero'
import { SubjectCard } from '@/features/subjects/components/SubjectCard'
import { subjects } from '@/features/subjects/data/subjects'

export default function HomePage() {
  return (
    <>
      <Hero />

      <section className="container-page pt-10 sm:pt-14" aria-labelledby="worlds-heading">
        <h2 id="worlds-heading" className="text-headline mb-5">
          Choose a world
        </h2>
        <ul className="grid grid-cols-2 gap-4 sm:gap-6 [&>li:last-child:nth-child(odd)]:col-span-2">
          {subjects.map((subject) => (
            <li key={subject.id}>
              <SubjectCard subject={subject} />
            </li>
          ))}
        </ul>
      </section>

      <FeatureGrid />
    </>
  )
}
