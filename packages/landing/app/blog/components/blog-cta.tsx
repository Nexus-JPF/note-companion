import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { BlogCta } from '@/lib/blog-cta';
import { SIGN_UP_URL } from '@/lib/site-url';

// PostHog autocapture turns data-ph-capture-attribute-* into event properties,
// so sign-up clicks can be split by placement.

export function BlogInlineCta({ cta }: { cta: BlogCta }) {
  return (
    <aside
      aria-label="Try Note Companion"
      className="my-10 border-l-4 border-primary bg-muted px-5 py-4 text-base leading-7 text-gray-700"
    >
      {cta.inline}{' '}
      <a
        href={SIGN_UP_URL}
        data-ph-capture-attribute-cta_placement="blog_inline"
        className="font-medium text-primary underline underline-offset-4 hover:no-underline"
      >
        {cta.action}
      </a>
    </aside>
  );
}

export function BlogEndCta({ cta }: { cta: BlogCta }) {
  return (
    <aside
      aria-labelledby="blog-cta-title"
      className="mx-auto mt-12 max-w-4xl rounded-lg border border-border bg-muted p-6 sm:p-8"
    >
      <p
        id="blog-cta-title"
        className="text-2xl font-bold tracking-tight text-gray-900"
      >
        {cta.title}
      </p>
      <p className="mt-3 text-base leading-7 text-gray-700">{cta.body}</p>
      <Button asChild size="lg" className="mt-6">
        <a
          href={SIGN_UP_URL}
          data-ph-capture-attribute-cta_placement="blog_end"
        >
          {cta.action}
          <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
        </a>
      </Button>
      <p className="mt-3 text-sm text-muted-foreground">
        {cta.note}
      </p>
    </aside>
  );
}
