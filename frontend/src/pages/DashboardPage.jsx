import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { UserContext, ActionsContext, OrgContext } from '../context/DataContext';
import Navbar from '../components/Navbar';
import TabBar from '../components/TabBar';
import OverviewTab from '../components/OverviewTab';
import TasksTab from '../components/TasksTab';
import ChatTab from '../components/ChatTab';
import DocumentsTab from '../components/DocumentsTab';
import { useNavigate } from 'react-router-dom';
import { useParams } from 'react-router-dom';

const socket = io('http://localhost:5000');

export default function DashboardPage() {
  const { currentUser } = useContext(UserContext);
  console.log("This is the current user from context at dashboard: ",currentUser);
  const { logout } = useContext(ActionsContext);

  const {orgId, projectId}=useParams();

  const [activeTab, setActiveTab] = useState('overview');
  
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [taskTitle, setTaskTitle] = useState('');
  const [notifications, setNotifications] = useState([]);
  
  const [queryResults, setQueryResults] = useState([]);
  const [queryType, setQueryType] = useState('status');
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  
  const [projectBrief, setProjectBrief] = useState(currentUser?.organization?.projectBrief || 'Loading brief...');
  const [isEditingBrief, setIsEditingBrief] = useState(false);

  //const orgId = currentUser?.organization?._id || currentUser?.organization;

  const fetchTasks = async () => {
    console.log("Fetching of tasks started");

    try{
      const response = await axios.get(`http://localhost:5000/api/tasks/${projectId}`);
      console.log("This is the response for task data: ", response.data);
      
      setTasks(response.data);
    } catch(error) {
      console.error('Error fetching tasks: ', error);
    }
  };

  const runDynamicQuery = async (type) => {
    try {
      const response = await axios.post('http://localhost:5000/api/query', {
        projectId: projectId,
        groupBy: type,
      });
      setQueryResults(response.data);
    } catch(error){
      console.error('Error running query: ', error);
    }
  };

  useEffect(() => {

    if(!projectId) return;

    const fetchProjectDetails=async()=>{

      compare.log("Fetching of project details started");
      try{
        const response=await axios.get(`http://localhost:5000/api/projects/${projectId}`);

        console.log("This response for data of selected project: ", response.data);
        setProject(response.data);
        setProjectBrief(response.data.projectBrief);

      }catch(error){
        console.error("Failed to load project details: ",error)
      }
    };

    fetchProjectDetails();
    fetchTasks();
    runDynamicQuery(queryType);

    socket.emit('join_workspace', projectId);
      
    socket.on('task_added', (data) => {
      setNotifications((prev) => [data.message, ...prev]);
      fetchTasks();
      runDynamicQuery(queryType);
    });
      
    socket.on('task_updated', (data) => {
      setNotifications((prev) => [data.message, ...prev]);
      fetchTasks();
      runDynamicQuery(queryType);
    });
      
    socket.on('task_deleted', (data)=>{
      setNotifications((prev) => [data.message,...prev]);
      fetchTasks();
      runDynamicQuery(queryType);
    });

    return () => {
      socket.off('task_added');
      socket.off('task_updated');
      socket.off('task_deleted');
    };
    
  }, [projectId, queryType]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`http://localhost:5000/api/tasks`, { title: taskTitle, assigneeId: currentUser._id, projectId: projectId, userName: currentUser.name});
      setTaskTitle('');
      fetchTasks();
      runDynamicQuery(queryType);
    } catch (error) { console.error('Error creating task: ', error); }
  };

  const handleDeleteTask = async (taskId) => {
    if (window.confirm('Do you want to delete this task?')) {
      try {
        await axios.delete(`http://localhost:5000/api/tasks/${taskId}`);
        fetchTasks();
        runDynamicQuery(queryType);
      } catch (error) { console.error('Error deleting the task', error); }
    }
  };

  const handelUpdateStatus = async (taskId, newStatus, title) => {
    try {
      await axios.put(`http://localhost:5000/api/tasks/${taskId}`, { status: newStatus, projectId: projectId, title: taskTitle, userName: currentUser.name });
      fetchTasks();
      runDynamicQuery(queryType);
    } catch (error) { console.error('Error updating the task: ', error); }
  };

  const handleAiGenerate = async (e) => {
    e.preventDefault();
    setIsAiLoading(true);
    try {
      await axios.post('http://localhost:5000/api/ai/generate', { prompt: aiPrompt, assigneeId: currentUser._id, projectId: projectId, userName: currentUser.name });
      setAiPrompt('');
      fetchTasks();
      runDynamicQuery(queryType);
    } catch (error) {
      alert('AI Generation failed. Check backend console.');
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSafeLogout = () => {
    socket.disconnect();
    logout();
    socket.connect();
  };

  const handleSaveBrief = async () => {
    try {
      console.log("Request received for updating project brief");

      await axios.put(`http://localhost:5000/api/user/projects/${projectId}/brief`, { projectBrief });
      setIsEditingBrief(false);
      
      alert('Project brief saved successfully');
    } catch (error) {
      console.error('Error saving brief: ', error);
      alert('Failed to save');
    }
  };

  const handleQueryChange = (newType) => {
    setQueryType(newType);
    runDynamicQuery(orgId, newType);
  };

  const navigate=useNavigate();
  const handleBack= ()=>{
    navigate(`/home/org/${orgId}`);
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col">
      
      <Navbar currentUser={currentUser} onLogout={handleSafeLogout} onBack={handleBack} />
      
      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8">

        {activeTab === 'overview' && (
          <OverviewTab
            aiPrompt={aiPrompt}
            setAiPrompt={setAiPrompt}
            isAiLoading={isAiLoading}
            onAiSubmit={handleAiGenerate}
            queryType={queryType}
            queryResults={queryResults}
            onQueryChange={handleQueryChange}
            notifications={notifications}
          />
        )}

        {activeTab === 'tasks' && (
          <TasksTab
            currentUser={currentUser}
            tasks={tasks}
            taskTitle={taskTitle}
            setTaskTitle={setTaskTitle}
            onCreateTask={handleCreateTask}
            onUpdateStatus={handelUpdateStatus}
            onDeleteTask={handleDeleteTask}
          />
        )}

        {activeTab === 'chat' && (
          <ChatTab 
            socket={socket} 
            projectId={projectId} 
          />
        )}

        {activeTab === 'documents' && (
          <DocumentsTab
            projectId={projectId}
            projectBrief={projectBrief}
            setProjectBrief={setProjectBrief}
            isEditingBrief={isEditingBrief}
            setIsEditingBrief={setIsEditingBrief}
            onSaveBrief={handleSaveBrief}
          />
        )}

      </main>
    </div>
  );
}
