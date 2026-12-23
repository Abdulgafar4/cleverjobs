
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { jobService, type Job } from '@/services/jobService';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  MapPin, Briefcase, Clock, DollarSign, 
  ArrowLeft, Share2, ExternalLink,
  Bookmark
} from 'lucide-react';
import AnimatedTransition from '@/components/AnimatedTransition';
import JobDescription from '@/components/job/JobDescription';

const JobDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const canGoBack = useLocation().state?.canGoBack === true;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);
  const { data: job, isLoading, isError } = useQuery({
    queryKey: ['job', id],
    queryFn: () => jobService.getJobById(id!),
    enabled: !!id,
    staleTime: 5 * 60_000,
    // Show the copy already loaded by the list while the fresh one arrives.
    placeholderData: () =>
      queryClient
        .getQueriesData<Job[]>({ queryKey: ['jobs'] })
        .flatMap(([, list]) => list ?? [])
        .find(item => item.id === id),
  });

  // Imported listings have no employer on our side, so applications go to the source site.
  const externalUrl =
    job && !job.employerId && /^https?:\/\//i.test(job.applicationUrl ?? '') ? job.applicationUrl : undefined;

  const handleApply = async () => {
    if (externalUrl) {
      window.open(externalUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    try {
      // Check if user is authenticated
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        // User is not logged in, redirect to login page
        toast({
          title: "Sign in required",
          description: "Please sign in to apply for this job",
        });
        navigate('/auth', { 
          state: { returnTo: `/apply/${id}` } 
        });
        return;
      }
      
      // User is logged in, navigate to apply page
      navigate(`/apply/${id}`);
    } catch (error) {
      console.error("Error checking authentication:", error);
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleShare = async () => {
    if (!job) return;
    
    const jobUrl = `${window.location.origin}/jobs/${job.id}`;
    const shareData = {
      title: `${job.title} at ${job.company}`,
      text: `Check out this job: ${job.title} at ${job.company} - ${job.location}. ${job.salary}`,
      url: jobUrl,
    };

    try {
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        toast({
          title: "Shared!",
          description: "Job link shared successfully",
        });
      } else {
        // Fallback: Copy to clipboard with job details
        const shareMessage = `${job.title} at ${job.company}\n${job.location} • ${job.type}\n${job.salary}\n\n${jobUrl}`;
        await navigator.clipboard.writeText(shareMessage);
        toast({
          title: "Link copied!",
          description: "Job details copied to clipboard",
        });
      }
    } catch (error: any) {
      // User cancelled or error occurred
      if (error.name !== 'AbortError') {
        // Fallback: Copy to clipboard with job details
        try {
          const shareMessage = `${job.title} at ${job.company}\n${job.location} • ${job.type}\n${job.salary}\n\n${jobUrl}`;
          await navigator.clipboard.writeText(shareMessage);
          toast({
            title: "Link copied!",
            description: "Job details copied to clipboard",
          });
        } catch (clipboardError) {
          toast({
            title: "Error",
            description: "Failed to share job",
            variant: "destructive",
          });
        }
      }
    }
  };
  
  if (isLoading) {
    return (
      <AnimatedTransition>
        <main className="min-h-screen pt-24 pb-16">
          <div className="container px-4 sm:px-6 lg:px-8 mx-auto">
            <div className="flex items-center justify-center min-h-[60vh]">
              <div className="text-center">
                <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading job details...</p>
              </div>
            </div>
          </div>
        </main>
      </AnimatedTransition>
    );
  }

  if (!job) {
    return (
      <AnimatedTransition>
        <main className="min-h-screen pt-24 pb-16">
          <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
            <p className="text-muted-foreground">
              {isError ? "We couldn't load this job. Please try again." : 'This job is no longer available.'}
            </p>
            <Button asChild>
              <Link to="/jobs">Back to jobs</Link>
            </Button>
          </div>
        </main>
      </AnimatedTransition>
    );
  }
  
  return (
    <AnimatedTransition>
      <main className="min-h-screen pt-24 pb-16">
        <div className="container px-4 sm:px-6 lg:px-8 mx-auto">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="md:w-2/3">
              {/* Back button */}
              <Link 
                to="/jobs"
                onClick={(e) => {
                  if (!canGoBack) return;
                  e.preventDefault();
                  navigate(-1);
                }}
                className="inline-flex items-center text-muted-foreground hover:text-foreground mb-6"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back to jobs
              </Link>
              
              {/* Job header */}
              <div className="bg-white rounded-xl border shadow-sm p-6 mb-6">
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                  <div className="w-16 h-16 rounded-md overflow-hidden border bg-white flex items-center justify-center">
                    {job.logo ? (
                      <img 
                        src={job.logo} 
                        alt={`${job.company} logo`}
                        className="w-14 h-14 object-contain"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://via.placeholder.com/56?text=' + job.company.charAt(0);
                        }}
                      />
                    ) : (
                      <div className="w-14 h-14 bg-primary/10 flex items-center justify-center text-primary font-semibold text-2xl">
                        {job.company.charAt(0)}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex-1">
                    <h1 className="text-2xl sm:text-3xl font-medium">{job.title}</h1>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-primary font-medium">{job.company}</span>
                      {job.featured && (
                        <Badge variant="default">Featured</Badge>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex gap-2 sm:self-start">
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="rounded-full h-10 w-10"
                      onClick={handleShare}
                      aria-label="Share job"
                    >
                      <Share2 className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="rounded-full h-10 w-10">
                      <Bookmark className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Location</p>
                      <p className="font-medium">{job.location}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Job Type</p>
                      <p className="font-medium">{job.type}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <DollarSign className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Salary</p>
                      <p className="font-medium">{job.salary}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Posted</p>
                      <p className="font-medium">{job.posted}</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
                  <Button size="lg" className="px-8" onClick={handleApply}>
                    Apply Now
                    {externalUrl && <ExternalLink className="ml-2 h-4 w-4" />}
                  </Button>
                  <Button variant="outline" size="lg">
                    Save Job
                  </Button>
                </div>
              </div>
              
              {/* Job description */}
              <div className="bg-white rounded-xl border shadow-sm p-6 mb-6">
                <h2 className="sr-only">Job Description</h2>
                <JobDescription description={job.description} />
              </div>
              
              {/* Job requirements */}
              {job.requirements.length > 0 && (
                <div className="bg-white rounded-xl border shadow-sm p-6">
                  <h2 className="text-xl font-medium mb-4">Requirements</h2>
                  <ul className="space-y-2">
                    {job.requirements.map((requirement, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2.5"></div>
                        <span className="flex-1">{requirement}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            
            <div className="md:w-1/3">
              {/* Company information */}
              <div className="bg-white rounded-xl border shadow-sm p-6 mb-6 sticky top-24">
                <h2 className="text-xl font-medium mb-4">Company Information</h2>
                <h3 className="font-medium">{job.company}</h3>
                <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4" />
                  <span>{job.location}</span>
                </div>
                {externalUrl && (
                  <Button asChild variant="outline" className="mt-5 w-full">
                    <a href={externalUrl} target="_blank" rel="noopener noreferrer">
                      View original listing <ExternalLink className="ml-2 h-4 w-4" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </AnimatedTransition>
  );
};

export default JobDetail;
