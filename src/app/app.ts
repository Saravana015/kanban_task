import { Component,OnInit,ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DragDropModule, CdkDragDrop, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { KanbanService } from './kanban.service';


interface Task {
  id: number;
  title: string;
  description: string;
  date: string;
  priority: string;
  status: string;
  expanded?: boolean;
}

interface Column {
  id: string;
  name: string;
  tasks: Task[];
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule],
  templateUrl: './app.html',
  styleUrls: ['./app.css']   // ✅ FIXED (styleUrls not styleUrl)
  
})
export class App implements OnInit {

  constructor(
  private cdr: ChangeDetectorRef,
  private kanbanService: KanbanService
) {}

  columns: Column[] = [
   { id: 'todo', name: 'Todo', tasks: [] },
  { id: 'inprogress', name: 'In Progress', tasks: [] },
  { id: 'done', name: 'Done', tasks: [] }
  ];

  user = {
  name: '',
  email: '',
  photo: ''
};



  // ===== AUTH STATE =====
isLoggedIn = false;
isLoginMode = true; // true = login, false = signup

authName = '';
authEmail = '';
authPassword = '';
authConfirmPassword = '';
authError = '';

  showmodal = false;
  selectedColumnId: string = '';

  newTitle = '';
  newDescription = '';
  newDate = '';
  newPriority = 'Medium';
  showAddModal = false;


showEditModal = false;
showDeleteModal = false;

// Column Modals
showAddColumnModal = false;
showDeleteColumnModal = false;

// Selected Items
taskToEdit: Task | null = null;
taskToDelete: Task | null = null;
columnToDelete: Column | null = null;

newColumnName = '';
searchText: string = '';
selectedPriority: string = 'all';

showFilter = false;

filterPriority = 'all';
filterDate = 'all';

isDropdownOpen : boolean = false;

showProfileModal: boolean = false;





toasts: { id: number; message: string; type: string }[] = [];

showToast(message: string, type: string = 'info') {
  const id = Date.now();
  
  this.toasts.push({ id, message, type });
  
  setTimeout(() => {
    this.toasts = this.toasts.filter(t => t.id !== id);
    this.cdr.detectChanges();
  }, 3000);
}

toggleDropdown() {
  this.isDropdownOpen = !this.isDropdownOpen;
}
onImageSelected(event: any) {
  const file = event.target.files[0];

  if (file) {
    const reader = new FileReader();

    reader.onload = () => {
      this.user.photo = reader.result as string;
    };

    reader.readAsDataURL(file);
  }
}
saveProfile() {
  localStorage.setItem('currentUser', JSON.stringify(this.user));
  this.isDropdownOpen = false;
  this.showToast('Profile updated successfully!', 'success');
}

openProfile() {
  this.showProfileModal = true;
}

closeProfile() {
  this.showProfileModal = false;
}

filterTasks(tasks:any[]){

  return tasks.filter(task => {

    const searchMatch =
      task.title.toLowerCase().includes(this.searchText.toLowerCase());

    const priorityMatch =
      this.filterPriority === 'all' ||
      task.priority === this.filterPriority;

    let dateMatch = true;

    if(this.filterDate === 'today'){
      const today = new Date().toISOString().split('T')[0];
      dateMatch = task.date === today;
    }

    if(this.filterDate === 'overdue'){
      const today = new Date().toISOString().split('T')[0];
      dateMatch = task.date < today;
    }

    return searchMatch && priorityMatch && dateMatch;

  });

}

toggleFilter(){
  this.showFilter = !this.showFilter;
}

 
loadColumnsFromAPI() {
  this.kanbanService.getColumns().subscribe({
    next: (data: any[]) => {
      console.log("Loaded from API:", data);

      
      this.columns = [...data];

     
      this.cdr.detectChanges();
    },
    error: (err) => {
      console.error("Error loading columns:", err);
    }
  });
}
 ngOnInit() {

  const currentuser = localStorage.getItem('currentUser');

  if (currentuser) {
    this.user = JSON.parse(currentuser);
    this.isLoggedIn = true;

    // 🔥 LOAD COLUMNS ONLY AFTER LOGIN CONFIRMED
    this.loadColumnsFromAPI();

  } else {
    this.isLoggedIn = false;
  }

}





  addTask() {
  if (!this.newTitle || !this.newDate) return;

  const column = this.columns.find(c => c.id === this.selectedColumnId);
  if (!column) return;

  const newTask: Task = {
    id: Date.now(),
    title: this.newTitle,
    description: this.newDescription,
    date: this.newDate,
    priority: this.newPriority,
    status: column.id,
    expanded: false
  };

  column.tasks.push(newTask);

  this.kanbanService.updateColumn(column).subscribe(() => {
    console.log("Task added via API");
  });

  this.closeAddModal();
  this.showToast('Task created successfully!', 'success');
}

 onDrop(event: CdkDragDrop<Task[]>) {

  // Same column reorder
  if (event.previousContainer === event.container) {

    moveItemInArray(
      event.container.data,
      event.previousIndex,
      event.currentIndex
    );

    const column = this.columns.find(
      col => col.id === event.container.id
    );

    if (column) {
      this.kanbanService.updateColumn(column).subscribe(() => {
        console.log("Column order updated via API");
      });
    }

  } else {

    // Move task between columns
    transferArrayItem(
      event.previousContainer.data,
      event.container.data,
      event.previousIndex,
      event.currentIndex
    );

    const movedTask = event.container.data[event.currentIndex];

    const sourceColumn = this.columns.find(
      col => col.id === event.previousContainer.id
    );

    const targetColumn = this.columns.find(
      col => col.id === event.container.id
    );

    if (targetColumn && sourceColumn) {

      // Update task status
      movedTask.status = targetColumn.id;

      // Update BOTH columns in API
      this.kanbanService.updateColumn(sourceColumn).subscribe(() => {
        console.log("Source column updated via API");
      });

      this.kanbanService.updateColumn(targetColumn).subscribe(() => {
        console.log("Target column updated via API");
      });
    }
  }

}

  openEditModal(task: Task) {
  this.taskToEdit = { ...task };
  this.showEditModal = true;
}

updateTask() {
  if (!this.taskToEdit) return;

  for (let column of this.columns) {
    const index = column.tasks.findIndex(
      t => t.id === this.taskToEdit!.id
    );

    if (index !== -1) {
      column.tasks[index] = this.taskToEdit;

      this.kanbanService.updateColumn(column).subscribe(() => {
        console.log("Task updated via API");
      });

      break;
    }
  }

  this.showEditModal = false;
  this.taskToEdit = null;
}

  openDeleteModal(task: Task) {
  this.taskToDelete = task;
  this.showDeleteModal = true;
}

confirmDelete() {
  if (!this.taskToDelete) return;

  for (let column of this.columns) {
    const originalLength = column.tasks.length;

    column.tasks = column.tasks.filter(
      t => t.id !== this.taskToDelete!.id
    );

    if (column.tasks.length !== originalLength) {
      this.kanbanService.updateColumn(column).subscribe(() => {
        console.log("Task deleted via API");
      });
    }
  }

  this.showDeleteModal = false;
  this.taskToDelete = null;
  this.showToast("Task deleted successfully!", "delete");
}

cancelDelete() {
  this.showDeleteModal = false;
  this.taskToDelete = null;
}

  toggleDescription(task: Task) {
    task.expanded = !task.expanded;
  }

  openAddModal(columnId: string) {
  this.selectedColumnId = columnId;
  this.showAddModal = true;
}

  closeAddModal() {
    this.showAddModal = false;
    
  }

  openAddColumnModal() {
  this.showAddColumnModal = true;
}

addColumn() {
  if (!this.newColumnName) return;

  const newColumn = {
    id: Date.now().toString(),
    name: this.newColumnName,
    tasks: []
  };

  // 🔥 1. Instantly update UI
  this.columns.push(newColumn);
  this.columns = [...this.columns];

  // 🔥 2. Call API in background
  this.kanbanService.addColumn(newColumn).subscribe();

  this.newColumnName = '';
  this.showAddColumnModal = false;
  this.showToast('Column added successfully!', 'success');
}



  openDeleteColumnModal(column: Column) {
  this.columnToDelete = column;
  this.showDeleteColumnModal = true;
}

confirmDeleteColumn() {
  if (!this.columnToDelete) return;

  const columnId = this.columnToDelete.id;

  // 🔥 1. Remove instantly from UI
  this.columns = this.columns.filter(c => c.id !== columnId);

  // 🔥 2. Call API in background
  this.kanbanService.deleteColumn(columnId).subscribe({
    next: () => {
      console.log("Column deleted via API");
    },
    error: (err) => {
      console.error("Delete failed", err);
    }
  });

  this.showDeleteColumnModal = false;
  this.columnToDelete = null;

  this.showToast('Column deleted successfully!', 'delete');
}

cancelDeleteColumn() {
  this.showDeleteColumnModal = false;
  this.columnToDelete = null;
}
  getConnectedLists() {
    return this.columns.map(c => c.id);
  }

  toggletask(task:Task){
    task.expanded = !task.expanded;
  }

  toggleAuthMode() {
  this.isLoginMode = !this.isLoginMode;
  this.authError = '';
}

signUp() {
  if (!this.authName || !this.authEmail || !this.authPassword || !this.authConfirmPassword) {
    this.authError = 'All fields are required';
    return;
  }

  if (this.authPassword !== this.authConfirmPassword) {
    this.authError = 'Passwords do not match';
    return;
  }

  const users = JSON.parse(localStorage.getItem('users') || '[]');

  if (users.find((u: any) => u.email === this.authEmail)) {
    this.authError = 'Email already exists';
    return;
  }

  users.push({
    name: this.authName,
    email: this.authEmail,
    password: this.authPassword
  });

  localStorage.setItem('users', JSON.stringify(users));

  this.showToast('Account created successfully!', 'success');

  this.isLoginMode = true;
  this.authName = '';
  this.authEmail = '';
  this.authPassword = '';
  this.authConfirmPassword = '';
}

signIn() {
  if (!this.authEmail || !this.authPassword) {
    this.authError = 'Email and Password required';
    return;
  }

  const users = JSON.parse(localStorage.getItem('users') || '[]');

  const user = users.find(
    (u: any) => u.email === this.authEmail && u.password === this.authPassword
  );

  if (!user) {
    this.authError = 'Invalid credentials';
    return;
  }

  localStorage.setItem('currentUser', JSON.stringify(user));
  this.user = { ...user };
  this.isLoggedIn = true;
  this.loadColumnsFromAPI();
  this.showToast('Login successful!', 'success');

  this.authEmail = '';
  this.authPassword = '';
}

logout() {
  localStorage.removeItem('currentUser');
  this.isLoggedIn = false;

  this.authEmail = '';
  this.authPassword = '';
  this.isLoginMode = true;

  this.showToast('Logged out successfully', 'info');
}
  
getCurrentUserName() {
  const user = localStorage.getItem('currentUser');
  if (!user) return '';
  return JSON.parse(user).name;
}
  


getTotalTasks() {
  return this.columns.reduce((total, col) => total + col.tasks.length, 0);
}

getTasksByColumn(columnName: string) {
  const column = this.columns.find(
    c => c.name.toLowerCase() === columnName.toLowerCase()
  );
  return column ? column.tasks.length : 0;
}

getCompletionPercentage() {
  const total = this.getTotalTasks();
  const done = this.getTasksByColumn('Done');

  if (total === 0) return 0;

  return Math.round((done / total) * 100);
}

getColumnPercentage(columnName: string): number {
  const total = this.getTotalTasks();
  if (total === 0) return 0;

  const columnTasks = this.getTasksByColumn(columnName);
  return Math.round((columnTasks / total) * 100);
}

getColumnProgress(column: Column): number {
  const total = this.getTotalTasks();
  if (total === 0) return 0;

  return Math.round((column.tasks.length / total) * 100);
}
}