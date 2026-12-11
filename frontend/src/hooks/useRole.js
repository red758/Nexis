import { useContext } from 'react';
import { UserContext } from '../context/DataContext';
import { useParams } from 'react-router-dom';

export default function useRole() {
  const { currentUser } = useContext(UserContext);

  const {orgId} = useParams();
  console.log("This is user orgId for role checking: ", orgId);

  const currentMembership=currentUser.memberships.find((m)=>m.organization._id==orgId);
  console.log("this is currentmembership: ", currentMembership);

  const role=currentMembership.role;
  console.log("This is the role of user: ", role);

  return {
    role//,                              
    //isAdmin: role === 'admin',         
    //isDeveloper: role === 'collabortaor', 
    //isClient: role === 'client'
  };
}
