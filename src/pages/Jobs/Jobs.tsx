
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useScrollRestoration } from '@/hooks/use-scroll-restoration';
import { jobService } from '@/services/jobService';
import SearchBar from '@/components/SearchBar';
import JobCard from '@/components/JobCard';
import JobCardSkeleton from '@/components/JobCardSkeleton';
import FilterPanel from '@/components/FilterPanel';
import { Button } from '@/components/ui/button';
import { Filter, Briefcase, X } from 'lucide-react';
import { filterByCategory, toJobCategory } from '@/lib/jobCategories';
import AnimatedTransition from '@/components/AnimatedTransition';

type Filters = { location: string[]; type: string[] };

const isChosen = (value: string) => !!value && value !== 'any';

const Jobs = () => {
  // The URL holds search and filters, so they survive going to a job and back.
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const filters: Filters = {
    location: params.getAll('location').filter(isChosen),
    type: params.getAll('type').filter(isChosen),
  };
  const category = toJobCategory(params.get('category'));
  const [showFilters, setShowFilters] = useState(false);
  const [resetCount, setResetCount] = useState(0);

  const { data: allJobs = [], isPending, isError, refetch } = useQuery({
    queryKey: ['jobs', query, filters.location[0] ?? '', filters.type],
    queryFn: () => jobService.getJobs({ query, location: filters.location[0], type: filters.type }),
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });

  const jobs = filterByCategory(allJobs, category);

  useScrollRestoration(!isPending);

  const updateParams = (next: { query: string } & Filters) => {
    const updated = new URLSearchParams();
    if (next.query) updated.set('q', next.query);
    if (category) updated.set('category', category);
    next.location.forEach(value => updated.append('location', value));
    next.type.forEach(value => updated.append('type', value));
    setParams(updated, { replace: true });
  };

  const setFilters = (action: Filters | ((previous: Filters) => Filters)) => {
    updateParams({ query, ...(typeof action === 'function' ? action(filters) : action) });
  };

  const handleSearch = (values: { query: string; location: string; type: string }) => {
    const pick = (value: string, current: string[]) => (value ? [value].filter(isChosen) : current);
    updateParams({
      query: values.query,
      location: pick(values.location, filters.location),
      type: pick(values.type, filters.type),
    });
  };

  const clearAll = () => {
    setParams({}, { replace: true });
    setResetCount(count => count + 1);
  };

  return (
    <AnimatedTransition>
      <main className="min-h-screen">
        <div className="pt-28 pb-8 bg-secondary/30">
          <div className="container px-4 sm:px-6 lg:px-8 mx-auto">
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-3xl font-medium flex items-center gap-2">
                <Briefcase className="w-7 h-7" />
                Browse Jobs
              </h1>
              <Button
                variant="outline"
                className="md:hidden flex items-center gap-2"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="w-4 h-4" />
                Filters
              </Button>
            </div>
            <SearchBar
              variant="inline"
              key={resetCount}
              initialValues={{ query, location: filters.location[0], type: filters.type[0] }}
              onSearch={handleSearch}
            />
          </div>
        </div>

        <div className="container px-4 sm:px-6 lg:px-8 mx-auto py-8">
          <div className="flex flex-col md:flex-row gap-8">
            <div className={`${showFilters ? 'block' : 'hidden'} md:block md:w-1/4 lg:w-1/5`}>
              <FilterPanel filters={filters} setFilters={setFilters} />
            </div>

            <div className="md:w-3/4 lg:w-4/5">
              <div className="mb-4 flex justify-between items-center">
                <p className="text-muted-foreground">
                  {isPending ? 'Loading jobs…' : `${jobs.length} job${jobs.length !== 1 ? 's' : ''} found`}
                </p>
                {category && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="gap-1.5 rounded-full capitalize"
                    aria-label={`Remove ${category} category filter`}
                    onClick={() => {
                      const updated = new URLSearchParams(params);
                      updated.delete('category');
                      setParams(updated, { replace: true });
                    }}
                  >
                    {category} <X className="h-3 w-3" />
                  </Button>
                )}
              </div>

              {isPending ? (
                <div className="grid gap-4">
                  {[...Array(6)].map((_, index) => (
                    <JobCardSkeleton key={index} />
                  ))}
                </div>
              ) : isError ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground mb-6">We couldn't load jobs. Please try again.</p>
                  <Button variant="outline" onClick={() => refetch()}>Retry</Button>
                </div>
              ) : jobs.length > 0 ? (
                <div className="grid gap-4">
                  {jobs.map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <h3 className="text-xl font-medium mb-2">No jobs found</h3>
                  <p className="text-muted-foreground mb-6">
                    Try adjusting your search or filter criteria
                  </p>
                  <Button
                    variant="outline"
                    onClick={clearAll}
                  >
                    Clear all filters
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </AnimatedTransition>
  );
};

export default Jobs;
