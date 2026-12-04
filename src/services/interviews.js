import {  authenticatedRequest, publicRequest, tenantRequest } from "./api";



export const interviewsService = {
  list(context) {
    if(context === "individual")
    {
     return authenticatedRequest("/api/v1/user/interviews",{
    method:"GET"
   });
    }
    return tenantRequest("/api/v1/organization/interviews",{
    method:"GET",
   });;
  },
  getPublicReport(token)
  {
   return publicRequest(`/api/v1/public/reports/${token}`,{
    method:"GET"
   })
  },
  getDetail(slug,context) {
    if(context === "individual")return authenticatedRequest(`/api/v1/user/interview/${slug}`,{method:"GET"})
    return tenantRequest(`/api/v1/organization/interview/${slug}`,{method:"GET"});
  },
  getPublicInterviewInfo(token){
   return publicRequest(`/api/v1/public/interviewInfo/${token}`,{
    method:"GET"
   })
  },
  saveExchange({interviewId,slug,aiMsg,userMsg,organizationId,isPublic=false,askedAt,askedAtMs,segmentId})
  {
    if(!isPublic && !organizationId)
    {
    return authenticatedRequest("/api/v1/user/interview/message",{
    method:"POST",
    body:JSON.stringify({interviewId,aiMsg,userMsg,askedAtMs,askedAt,segmentId}) })
    }
    return publicRequest("/api/v1/organization/interview/message",{
    method:"POST",
    body:JSON.stringify({organizationId,
    userMsg,
    aiMsg,
    interviewId,
    slug,askedAtMs,askedAt,segmentId})
    })
  },
  getLiveSession(id,isPublic,interview_meta) {
    if(isPublic)
    {
 return publicRequest("/api/v1/organization/interview/session",{
    method:"POST",
    body:JSON.stringify({slug:id,recordingMode:interview_meta?.recordingMode,mimeType: interview_meta?.mimeType,deviceType:interview_meta?.deviceType})
   })
    }
   return authenticatedRequest("/api/v1/user/interview/session",{
    method:"POST",
    body:JSON.stringify({slug:id})
   })
  
  },
  startInterviewUpload(interviewId,segmentId){
    return publicRequest("/api/v1/interview/upload/start",{
      method:"POST",
      body:JSON.stringify({interviewId,segmentId})
    })
  },
  getInterviewVideoUrls(interviewId, uploadId,segmentId){
   return publicRequest("/api/v1/interview/video/sign-url",{
    method:"POST",
    body:JSON.stringify({interviewId, uploadId,segmentId})
   })
  },
  sessionResumptionUpdate(update,interviewId)
  {
   return publicRequest(
      `/api/v1/interview/${interviewId}/session-resumption`,
      {
        method: "PATCH",
        body: JSON.stringify({
          handle: update.newHandle,
        }),
      }
    );
  },
   InterviewVideoComplete(segmentId, uploadId){
   return publicRequest(`/api/v1/interview/segments/${segmentId}/complete`,{
    method:"POST",
    body:JSON.stringify({uploadId})
   })
  },
  create(payload,context ) {

     if(context === "individual")
    {
     return authenticatedRequest("/api/v1/user/interview",{
    method:"POST",
    body:JSON.stringify({
    title: payload.title,
    role: payload.role,
    compName: payload.company,
    description: payload.description,
    skills: payload.skills,
    durationMinutes: payload.durationMinutes,
    evalutionCriteria:payload.criteria,
    interviewType:payload.interviewType,
    experienceLevel:payload.experienceLevel,
    resumeFocus:payload.resumeFocus,
    resumeMode:payload.resumeMode
    }),
   });
    }
     return tenantRequest("/api/v1/organization/interview",{
    method:"POST",
       body:JSON.stringify({
     title: payload.title,
    role: payload.role,
    compName: payload.company,
    description: payload.description,
    skills: payload.skills,
    email: payload.candidateEmail,
    durationMinutes: payload.durationMinutes,
     evalutionCriteria:payload.criteria,
    interviewType:payload.interviewType,
    experienceLevel:payload.experienceLevel
    }),
   });
  },
};
