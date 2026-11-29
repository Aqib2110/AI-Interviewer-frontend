import { useEffect } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { MousePointerClick, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InterviewList } from "@/components/interviews/InterviewList";
import { InterviewDetail } from "@/components/interviews/InterviewDetail";
import { EmptyState } from "@/components/common/States";
import { interviewsService } from "@/services";
import { useAsync, useMediaQuery } from "@/hooks/useAsync";
import { CandidateHeader } from "@/components/interviews/CandidateHeader";
import { TABS } from "@/components/interviews/InterviewDetail";
import { DetailSkeleton } from "@/components/common/States";
import { ErrorState } from "@/components/common/States";
import { useSession } from "@/context/SessionContext";
import { Tabs,TabsList,TabsContent,TabsTrigger } from "@/components/ui/tabs";
import { AnimatePresence } from "framer-motion";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { VideoModal } from "@/components/media/VideoModal";
import { ResumeModal } from "@/components/media/Resume";
import { useState } from "react";

export default function InterviewsPage() {  
    const [tab, setTab] = useState("overview");
      const [duration, setduration] = useState(null);
    const [video, setVideo] = useState({ open: false, at: 0 });
    const [resumeOpen, setResumeOpen] = useState(false);
    const { shareToken } = useParams();
  const navigate = useNavigate();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  
   const { data, loading, error, reload } = useAsync(() => interviewsService.getPublicReport(shareToken), [shareToken]);
     console.log(data,"data");
  const onBack = ()=>{navigate("/")}
  const Active = TABS.find((t) => t.key === tab)?.C ?? OverviewTab;
  
    const openVideo = (at = 0) => {
      if (data?.recording?.status === "ready") {
        setVideo({ open: true, at });
      }
    };
    if (loading) return <DetailSkeleton />;
    if (error) return <ErrorState error={error} onRetry={reload} />;


  return (
       <div className="space-y-5" data-testid="interview-detail">
         <CandidateHeader
           interview={data?.report}
           onBack={onBack}
           publicView={true}
           hasResume={!!data?.candidate?.resume}
           onOpenResume={() => setResumeOpen(true)}
         />
   
         <Tabs value={tab} onValueChange={setTab}>
           <div className="-mx-1 overflow-x-auto px-1">
             <TabsList className="h-10 bg-slate-100/80">
               {TABS.map((t) => (
                 <TabsTrigger
                   key={t.key}
                   value={t.key}
                   className="px-3.5 text-[13px]"
                   data-testid={`interview-tab-${t.key}`}
                 >
                   {t.label}
                 </TabsTrigger>
               ))}
             </TabsList>
           </div>
         </Tabs>
   
         <AnimatePresence mode="wait">
           <motion.div
             key={tab}
             initial={{ opacity: 0, y: 6 }}
             animate={{ opacity: 1, y: 0 }}
             exit={{ opacity: 0 }}
             transition={{ duration: 0.18 }}
           >
             <Active
               detail={data?.report}
               goTab={setTab}
               onOpenVideo={openVideo}
               onOpenResume={() => setResumeOpen(true)}
             />
           </motion.div>
         </AnimatePresence>
   
      {
  tab === "overview" && (
    <>
      <VideoModal
        open={video?.open}
        startAt={video?.at}
        onOpenChange={(open) =>
          setVideo((v) => ({ ...v, open }))
        }
        recording={{
          videoUrls: data?.report?.videoUrls,
          status: data?.report?.status,
        }}
        messages={data?.report?.Message}
        interview={data?.report}
        duration={duration}
        setduration={setduration}
      />

      {data?.report?.interviewCandidate?.resume && (
        <Panel
          title="Resume"
          description={data?.report?.interviewCandidate?.resume?.fileName}
          actions={
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setResumeOpen(true)}
                data-testid="profile-view-resume-button"
              >
                <Eye className="mr-1.5 h-3.5 w-3.5" />
                View
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadResume(data?.report?.interviewCandidate?.resume)
                }
                data-testid="profile-download-resume-button"
              >
                <Download className="h-3.5 w-3.5" />
              </Button>
            </div>
          }
          bodyClassName="bg-slate-100 p-4"
        >
          <ResumeDocument
            resume={data?.report?.interviewCandidate?.resume}
            name={data?.report?.interviewCandidate?.name}
            contact={data?.report?.interviewCandidate?.email ?? ""}
            className="px-6 py-6"
          />
        </Panel>
      )}

      <ResumeModal
        open={resumeOpen}
        onOpenChange={setResumeOpen}
        resume={data?.report?.interviewCandidate?.resume}
        candidate={data?.report?.interviewCandidate?.name}
      />
    </>
  )
}
       </div>
     );
}
