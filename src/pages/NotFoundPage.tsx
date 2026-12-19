import { Link } from 'react-router';
import { Compass } from 'lucide-react';
import { Page } from '@/components/Page';
import { EmptyState } from '@/components/ui/misc';

export function NotFoundPage() {
  return (
    <Page title="Not found">
      <EmptyState
        icon={<Compass />}
        title="This page does not exist"
        action={
          <Link
            to="/today"
            className="text-accent-600 dark:text-accent-400 text-sm font-medium hover:underline"
          >
            Go to Today
          </Link>
        }
      />
    </Page>
  );
}
