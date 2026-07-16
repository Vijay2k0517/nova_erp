from fastapi import APIRouter, Depends, HTTPException, status
from app.core.database import get_db
from app.middleware.auth_middleware import get_current_user
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from typing import List, Dict, Any, Optional

router = APIRouter(prefix="/org-chart", tags=["Org Structure"])

# Recursive node builder dictionary
def find_children(node_id: str, manager_map: Dict[str, List[Dict[str, Any]]]) -> List[Dict[str, Any]]:
    children = []
    for child in manager_map.get(node_id, []):
        child_id = child["id"]
        child["children"] = find_children(child_id, manager_map)
        children.append(child)
    return children

@router.get("/")
async def get_org_chart_hierarchy(
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Builds and returns an organization reporting hierarchy tree starting from roots.
    """
    # Fetch all active users
    cursor = db["users"].find({"is_deleted": {"$ne": True}})
    employees = await cursor.to_list(length=300)
    
    # 1. Format list to raw nodes
    nodes = []
    manager_map = {}
    
    for emp in employees:
        emp_id = str(emp["_id"])
        mgr_id = str(emp["manager_id"]) if emp.get("manager_id") else None
        
        node = {
            "id": emp_id,
            "name": f"{emp['first_name']} {emp['last_name']}",
            "role": emp["role"],
            "designation": emp.get("designation") or "Specialist",
            "department": emp.get("department") or "Technical",
            "email": emp["email"],
            "children": []
        }
        
        nodes.append(node)
        
        if mgr_id:
            if mgr_id not in manager_map:
                manager_map[mgr_id] = []
            manager_map[mgr_id].append(node)
            
    # 2. Identify root nodes
    # Root nodes are those whose manager_id is null, or whose manager_id does not exist in any index
    active_ids = {n["id"] for n in nodes}
    roots = []
    
    for emp in employees:
        emp_id = str(emp["_id"])
        mgr_id = str(emp["manager_id"]) if emp.get("manager_id") else None
        
        # If no manager or manager matches nonexistent user, treat as root executive
        if not mgr_id or mgr_id not in active_ids:
            # Find matching node
            root_node = next((n for n in nodes if n["id"] == emp_id), None)
            if root_node:
                roots.append(root_node)

    # 3. Recursively assemble reports
    for root in roots:
        root["children"] = find_children(root["id"], manager_map)

    # Fallback to single hierarchy if no roots mapped
    if not roots and nodes:
        # Sort nodes by role importance (Admin -> Manager -> HR -> Employee)
        role_ranks = {"Admin": 4, "Manager": 3, "HR": 2, "Employee": 1}
        nodes.sort(key=lambda x: role_ranks.get(x["role"], 0), reverse=True)
        # Select first node as root
        fallback_root = nodes[0]
        fallback_root["children"] = find_children(fallback_root["id"], manager_map)
        roots = [fallback_root]
        
    return roots
