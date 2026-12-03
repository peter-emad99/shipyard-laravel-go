export type MemberRole = 'owner' | 'editor' | 'viewer';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export interface Preferences {
    theme: 'system' | 'light' | 'dark';
    digest: boolean;
    learning_mode: boolean;
}

export interface UserSummary {
    id: number;
    name: string;
    email: string;
    avatar_url: string | null;
}

export interface RecentProject {
    name: string;
    slug: string;
    color: string;
}

export interface SharedProps {
    [key: string]: unknown;
    name: string;
    status: string | null;
    auth: {
        user: UserSummary | null;
        is_admin: boolean;
        verified: boolean;
        preferences: Preferences | null;
    };
    features: {
        maintenance_banner: boolean;
        kanban_board: boolean;
        dashboard_insights: boolean;
    };
    unread?: number;
    recent_projects?: RecentProject[];
}

export interface Project {
    id: number;
    owner_id: number;
    name: string;
    slug: string;
    description: string | null;
    color: string;
    webhook_url: string | null;
    wait_for_checks: boolean;
    archived_at: string | null;
    created_at: string;
    updated_at: string;
    owner?: UserSummary;
    latest_task?: Task | null;
    tasks_count?: number;
    open_tasks_count?: number;
    members_count?: number;
}

export interface ProjectMember {
    id: number;
    name: string;
    email: string;
    avatar_path: string | null;
    join: {
        role: MemberRole;
        created_at: string;
        updated_at: string;
    };
}

export interface AssignableMember extends UserSummary {
    role: MemberRole;
    open_tasks: number;
}

export interface ProjectStats {
    total: number;
    done: number;
    overdue: number;
    progress: number;
    computed_at: string;
}

export interface ChecklistItem {
    id?: number;
    task_id?: number;
    title: string;
    done: boolean;
}

export interface Attachment {
    id: number;
    task_id: number;
    user_id: number;
    name: string;
    size: number;
    created_at: string;
}

export interface Task {
    id: number;
    project_id: number;
    creator_id: number;
    assignee_id: number | null;
    title: string;
    body: string;
    status: TaskStatus;
    priority: Priority;
    due_on: string | null;
    completed_at: string | null;
    created_at: string;
    updated_at: string;
    project?: Project;
    creator?: UserSummary;
    assignee?: UserSummary | null;
    checklist?: ChecklistItem[];
    attachments?: Attachment[];
    comments_count?: number;
    attachments_count?: number;
    checklist_count?: number;
}

export interface CommentEntry {
    id: number;
    body: string;
    likes_count: number;
    user: UserSummary;
    when: string;
    created_at: string;
}

export interface CommentLikeSummary {
    comment_id: number;
    count: number;
    mine: boolean;
}

export interface Activity {
    id: number;
    user_id: number | null;
    subject_type: string;
    subject_id: number;
    description: string;
    created_at: string;
    user?: UserSummary | null;
}

export interface InboxItem {
    id: number;
    user_id: number;
    title: string;
    body: string;
    url: string | null;
    read_at: string | null;
    created_at: string;
}

export interface Paginator<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    next_page_url: string | null;
    prev_page_url: string | null;
}

export interface CursorPaginator<T> {
    data: T[];
    next_cursor: string | null;
    prev_cursor: string | null;
    next_page_url: string | null;
    prev_page_url: string | null;
}

export interface ThroughputPoint {
    day: string;
    completed: number;
    running_total: number;
}

export interface TrendPoint {
    day: string;
    open_tasks: number;
    done_tasks: number;
}

export interface WorkloadPoint {
    day: string;
    due: number;
}

export interface LeaderboardEntry {
    user_id: number;
    name: string;
    completed: number;
    open: number;
    position: number;
}

export interface AttentionItem {
    task_id: number;
    title: string;
    priority: Priority;
    project_name: string;
    project_slug: string;
    reason: 'overdue' | 'stale';
    due_on: string;
}

export interface LatestProjectActivity {
    project_id: number;
    project_name: string;
    project_slug: string;
    color: string;
    description: string | null;
    actor_name: string | null;
    happened_at: string | null;
}

export interface AdminUserRow {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    is_admin: boolean;
    created_at: string;
    projects_count?: number;
    assigned_tasks_count?: number;
}
