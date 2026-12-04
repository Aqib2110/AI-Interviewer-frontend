import { authenticatedRequest, tenantRequest } from "./api";




export const getOrganizations = ()=>{
return tenantRequest("/api/v1/user/organizations",{
  method:"GET"
});
}

export const switchContext = (tenantId)=>{
  if(!tenantId)
  {
    return authenticatedRequest("/api/v1/user/context/switch",{
      method:"POST"
    })
  }
return authenticatedRequest("/api/v1/user/context/switch",{
  method:"POST",
  body:JSON.stringify({tenantId})
});
}

export const membersService = {
  list() {
    return tenantRequest("/api/v1/organization/members",{
      method:"GET"
    })
  },
  updateRole(memberId, role) {
    return tenantRequest("/api/v1/organization/member/role",{
      method:"PUT",
      body:JSON.stringify({memberId,role})
    })
  },
  setStatus(memberId, status) {
    const m = members.find((x) => x.id === memberId);
    m.status = status;
    return respond(m, { latency: 500, mutation: true });
  },
  remove(memberId) {
    return tenantRequest("/api/v1/organization/member/role",{
      method:"DELETE",
      body:JSON.stringify({memberId})
    })
  },
};

export const invitationsService = {
  list() {
  return tenantRequest("/api/v1/organization/invitations",{
      method:"GET",
    })  
  },
  invite({ email, role }) {
     return tenantRequest("/api/v1/organization/invitation",{
      method:"POST",
      body:JSON.stringify({email,role})
    })
  },
  getMyInvitations(){
   return authenticatedRequest("/api/v1/user/invitations",{
    method:"GET"
   })
  },
  accept(token) {
    return authenticatedRequest("/api/v1/organization/invitation/accept",{
      method:"POST",
      body:JSON.stringify({tokenHash:token})
    })
  },
  getByToken(token) {
    return authenticatedRequest(`/api/v1/user/invitation/${token}`,{
      method:"GET"
    })
  },
  resend(id) {
    return tenantRequest("/api/v1/organization/invitation/resend",{
      method:"POST",
      body:JSON.stringify({invitationId:id})
    })
  }
};
