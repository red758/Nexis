const express=require('express');
const router=express.Router();
const Project=require('../models/Project');
const {requireRole} = require('../middleware/auth');

router.post('/', requireRole(['admin']), async(req,res)=>{
    try{
        console.log("Request received to add projects");
        
        const {name, organizationId, assignedMembers}=req.body;
        console.log("These are input data: ", name, " : ", organizationId," : ", assignedMembers );

        const newProject=await Project.create({
            name,
            organization: organizationId,
            assignedMembers: assignedMembers
        });

        console.log("This is the new project created: ", newProject);
        res.status(201).json(newProject)
    }catch(error){
        console.error("Create Project Error:",error)
        res.status(500).json({error:"Failed to create project"});
    }
});

router.get('/org/:orgId',requireRole(['admin','developer','client']), async(req,res)=>{
    try{
        console.log("Request received to fetch projects");

        const orgId=req.params.orgId;
        const userId=req.user.userId;
        const role=req.user.activeRole;

        console.log("These are the data for fetching: ", orgId," : ", userId," : ", role);

        let projects;

        if(role=='admin'){
            console.log("Role is found to be admin");
            projects=await Project.find({organization: orgId}).populate('assignedMembers','name role');
        } else{
            console.log("Role is not found as admin")
            projects=await Project.find({
                organization:orgId,
                assignedMembers:userId
            }).populate('assignedMembers','name role');
        } 

        console.log("These are the projects: ",projects)
        res.status(200).json(projects);
    } catch(error){
        console.error("Fetch Projects Error: ", error);
        res.status(500).json({error:"Failed to fetch projects"});
    }
});

router.put('/:id/brief',requireRole(['admin','developer']), async(req,res)=>{
    try{
        const projectId=req.params.id;
        const {projectBrief}=req.body;

        const updatedProject=await Project.findByIdAndUpdate(
            projectId,
            {projectBrief},
            {new:true}
        );

        if(!updatedProject) return res.status(404).json({error:"Project not found"});

        res.status(200).json(updatedProject);
    } catch(error){
        console.error("Brief Update Error: ", error);
        res.status(500).json({error:"Failed to update project brief"});
    }
});

router.get('/:id', async (req,res)=>{
    try{
        const project=await Project.findById(req.params.id);
        
        if(!project)return res.status(404).json({error:"Project not found"});
        res.status(200).json(project);
    }catch(error){
        console.error("Fetch Project Error: ",error);
        res.status(500).json({error:"Failed to feth projects"});
    }
});

module.exports=router;