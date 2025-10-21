document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Element Selection ---
    const hey = document.getElementById('hey');
    const circular_progress = document.getElementById('circular-progress');
    const percentage = document.getElementById('percentage');
    const newTaskInput = document.getElementById('newTaskInput');
    const main = document.getElementById('main');
    const addTaskBtn = document.getElementById('addTaskBtn');
    const usericon = document.getElementById('userIcon');
    const namePopover = document.getElementById('namePopover');
    const nameInput = document.getElementById('nameInput');
    const saveBtn = document.getElementById('saveNameBtn');
    const serc = document.getElementById('serc');

    // --- Global State & Configuration ---
    const taskColors = [
        '#6A0DAD', // Purple
        '#FF6347', // Red
        '#3CB371', // Green
        '#4682B4', // Blue
        '#FFD700'  // Gold
    ];
    let colorIndex = 0;
    
    // Tracks the current view: 'main' or a specific list ID
    let currentView = 'main';
    // The main data structure for lists and their sub-tasks
    let allLists = {}; 
    
    // Add a temporary 'back' button to navigate from sub-task view
    const backBtn = document.createElement('button');
    backBtn.textContent = '← Back to Lists';
    backBtn.style.cssText = 'padding: 10px; margin-bottom: 20px; background-color: #502959; color: white; border: none; border-radius: 8px; cursor: pointer; display: none; width: 100%;';
    main.parentNode.insertBefore(backBtn, main); // Insert above 'main'

    // ----------------------------------------------------------------
    // --- Utility Functions ---
    // ----------------------------------------------------------------

    function loadUsername() {
        // Uses your stored name if available, otherwise defaults.
        const savedName = localStorage.getItem('username');
        if (savedName) {
            hey.textContent = `hey, ${savedName}`;
            nameInput.value = savedName;
        } else {
            hey.textContent = 'hey there!';
        }
    }

    function updateOverallProgress() {
        const allListKeys = Object.keys(allLists);
        if (allListKeys.length === 0) {
            percentage.textContent = '0%';
            circular_progress.style.background = `conic-gradient(rgb(94, 43, 94) 0deg, #502959 0deg)`;
            return;
        }

        let totalTasks = 0;
        let completedTasks = 0;

        allListKeys.forEach(listId => {
            const list = allLists[listId];
            totalTasks += list.items.length;
            completedTasks += list.items.filter(item => item.completed).length;
        });

        let currentPercentage = 0;
        if (totalTasks > 0) {
            currentPercentage = Math.round((completedTasks / totalTasks) * 100);
        }
        percentage.textContent = `${currentPercentage}%`;

        const progressAngle = currentPercentage * 3.6;
        circular_progress.style.background = `conic-gradient(rgb(94, 43, 94) ${progressAngle}deg, #502959 ${progressAngle}deg)`;
    }

    function calculateListProgress(listId) {
        const list = allLists[listId];
        const total = list.items.length;
        const done = list.items.filter(item => item.completed).length;
        let progress = total === 0 ? 0 : Math.round((done / total) * 100);
        
        // Update the percentage text on the card itself
        const card = document.querySelector(`.new-task[data-list-id="${listId}"]`);
        if (card) {
             card.querySelector('.list-progress-percent').textContent = `${progress}%`;
        }
        return progress;
    }
    
    function saveAllLists() {
        localStorage.setItem('allLists', JSON.stringify(allLists));
        updateOverallProgress();
    }
    
    // --- Data Migration & Loading Function (The requested core logic) ---
    function loadAllLists() {
        const newLists = JSON.parse(localStorage.getItem('allLists'));
        // Check for the old key that stored simple array of tasks
        const oldTasks = JSON.parse(localStorage.getItem('tasks')); 

        if (newLists && Object.keys(newLists).length > 0) {
            // CASE 1: New data structure exists and is valid. Load normally.
            allLists = newLists;
            console.log("Loaded new list format.");
        } else if (oldTasks && Array.isArray(oldTasks) && oldTasks.length > 0) {
            // CASE 2: Old data exists! Perform migration.
            console.log("Old data found. Starting migration...");

            const migratedListId = Date.now().toString();
            
            // 1. Convert old tasks into the new 'items' array format
            const migratedItems = oldTasks.map(taskText => ({
                text: taskText,
                completed: false // Assuming old system didn't track completion, or default to false
            }));

            // 2. Create a single new list (card) to hold all migrated tasks
            allLists = {
                [migratedListId]: {
                    title: "Migrated Tasks (Old App)",
                    color: taskColors[0], // Use the first color
                    items: migratedItems
                }
            };

            // 3. Save the new structure immediately (and delete the old key)
            saveAllLists();
            localStorage.removeItem('tasks'); // Clean up old data key
            console.log(`Migration successful! Created 'Migrated Tasks (Old App)' list with ${migratedItems.length} items.`);

        } else {
            // CASE 3: No saved data found. Initialize empty state.
            allLists = {};
            console.log("No data found. Starting fresh.");
        }

        // Re-calculate colorIndex based on loaded lists (for seamless color continuation)
        const keys = Object.keys(allLists);
        if (keys.length > 0) {
            const lastColor = allLists[keys[keys.length - 1]].color;
            const lastIndex = taskColors.indexOf(lastColor);
            colorIndex = (lastIndex !== -1) ? (lastIndex + 1) % taskColors.length : 0;
        }
        
        renderMainView();
        loadUsername();
    }


    // ----------------------------------------------------------------
    // --- Renderer Functions ---
    // ----------------------------------------------------------------

    function renderMainView() {
        currentView = 'main';
        main.innerHTML = '';
        
        // FIX: Explicitly setting flex properties to ensure cards display side-by-side
        main.style.display = 'flex';
        main.style.flexWrap = 'wrap'; 
        main.style.gap = '20px'; 
        
        backBtn.style.display = 'none';
        
        Object.keys(allLists).forEach(listId => {
            const list = allLists[listId];
            const listElement = createListElement(list.title, listId, list.color);
            main.appendChild(listElement);
            calculateListProgress(listId); 
        });
        updateOverallProgress();
    }
    
    function renderListView(listId) {
        currentView = listId;
        main.innerHTML = '';
        
        // Set main to block for vertical list of sub-tasks
        main.style.display = 'block'; 
        main.style.flexWrap = 'nowrap'; // Override flex-wrap from main view
        main.style.gap = '0'; // Remove gap from main view
        
        backBtn.style.display = 'block';

        const list = allLists[listId];
        
        // Display the list title at the top
        const listTitle = document.createElement('h2');
        listTitle.textContent = list.title;
        listTitle.style.cssText = `color: ${list.color}; margin-bottom: 20px; text-decoration: underline;`;
        main.appendChild(listTitle);

        if (list.items.length === 0) {
            const emptyMsg = document.createElement('p');
            emptyMsg.textContent = 'No tasks in this list yet. Add one above!';
            emptyMsg.style.cssText = 'color: #888; text-align: center;';
            main.appendChild(emptyMsg);
        }

        // Use a loop that allows mutation (for deletion)
        list.items.forEach((item, index) => {
             const itemElement = createItemElement(item.text, item.completed, listId, index);
             main.appendChild(itemElement);
        });
    }

    // ----------------------------------------------------------------
    // --- Element Creation Functions ---
    // ----------------------------------------------------------------

    function createListElement(title, listId, color) {
        const listDiv = document.createElement('div');
        listDiv.classList.add('new-task'); 
        listDiv.dataset.listId = listId;
        listDiv.dataset.color = color;
        
        // **Card Styling**
        listDiv.style.backgroundColor = color;
        listDiv.style.color = 'white';
        listDiv.style.border = `2px solid ${color}`;
        listDiv.style.display = 'flex'; // Ensure flex for internal layout
        listDiv.style.flexDirection = 'column';
        listDiv.style.minHeight = '100px';
        listDiv.style.width = 'calc(50% - 10px)'; 
        listDiv.style.alignItems = 'flex-start';
        listDiv.style.padding = '15px';
        listDiv.style.boxSizing = 'border-box';
        listDiv.style.justifyContent = 'space-between';
        listDiv.style.cursor = 'pointer'; 
        listDiv.style.borderRadius = '15px'; 

        // **Header for Title and Delete Icon**
        const header = document.createElement('div');
        header.style.display = 'flex';
        header.style.justifyContent = 'space-between';
        header.style.alignItems = 'center';
        header.style.width = '100%';

        const taskTextSpan = document.createElement('span');
        taskTextSpan.classList.add('task-text');
        taskTextSpan.textContent = title;
        taskTextSpan.style.fontSize = '1.1em';
        taskTextSpan.style.fontWeight = 'bold';
        
        const removeButton = document.createElement('i');
        removeButton.classList.add('fa-solid', 'fa-trash-can');
        removeButton.setAttribute('aria-hidden', 'true');
        removeButton.style.color = 'white';
        removeButton.style.flexShrink = '0';

        removeButton.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent opening the list
            if (confirm(`Delete the entire list: "${title}"?`)) {
                delete allLists[listId];
                renderMainView(); 
                saveAllLists();
            }
        });

        header.appendChild(taskTextSpan);
        header.appendChild(removeButton);

        // **Progress Percentage**
        const progressPlaceholder = document.createElement('div');
        progressPlaceholder.classList.add('list-progress-percent');
        progressPlaceholder.textContent = '0%'; 
        progressPlaceholder.style.fontSize = '0.9em';
        progressPlaceholder.style.alignSelf = 'flex-start';
        progressPlaceholder.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
        progressPlaceholder.style.borderRadius = '5px';
        progressPlaceholder.style.padding = '3px 8px';
        progressPlaceholder.style.marginTop = 'auto';

        listDiv.appendChild(header);
        listDiv.appendChild(progressPlaceholder);

        // **Click to Open List View**
        listDiv.addEventListener('click', () => {
            renderListView(listId);
        });

        return listDiv;
    }
    
    function createItemElement(text, isCompleted, listId, index) {
        const itemDiv = document.createElement('div');
        itemDiv.classList.add('task-item'); 
        itemDiv.style.cssText = 'display: flex; justify-content: space-between; align-items: center;';

        const taskTextSpan = document.createElement('span');
        taskTextSpan.textContent = text;
        taskTextSpan.style.flexGrow = '1';
        taskTextSpan.style.marginRight = '10px';
        taskTextSpan.style.color = isCompleted ? '#888' : '#333';
        if (isCompleted) {
             taskTextSpan.style.textDecoration = 'line-through';
        }

        const checkIcon = document.createElement('i');
        checkIcon.classList.add('fa-solid', 'fa-circle-check');
        checkIcon.setAttribute('aria-hidden', 'true');
        checkIcon.style.color = isCompleted ? 'rgb(94, 43, 94)' : 'lime';
        checkIcon.style.cursor = 'pointer';

        checkIcon.addEventListener('click', () => {
            // Toggle completion in the data structure
            const list = allLists[listId];
            list.items[index].completed = !list.items[index].completed;
            
            // Toggle local styling
            taskTextSpan.style.textDecoration = list.items[index].completed ? 'line-through' : 'none';
            taskTextSpan.style.color = list.items[index].completed ? '#888' : '#333';
            checkIcon.style.color = list.items[index].completed ? 'rgb(94, 43, 94)' : 'lime';

            calculateListProgress(listId);
            updateOverallProgress();
            saveAllLists();
        });

        const removeButton = document.createElement('i');
        removeButton.classList.add('fa-solid', 'fa-trash-can');
        removeButton.setAttribute('aria-hidden', 'true');
        removeButton.style.color = '#dc2626';
        removeButton.style.marginLeft = '10px';
        removeButton.style.cursor = 'pointer';

        removeButton.addEventListener('click', () => {
            if (confirm('Delete this task?')) {
                // Remove task from the data structure
                allLists[listId].items.splice(index, 1);
                
                // Re-render the list view to ensure correct indexing after removal
                saveAllLists();
                renderListView(listId); 
            }
        });

        itemDiv.appendChild(taskTextSpan);
        itemDiv.appendChild(checkIcon);
        itemDiv.appendChild(removeButton);
        return itemDiv;
    }

    // ----------------------------------------------------------------
    // --- Event Listeners and Initial Load ---
    // ----------------------------------------------------------------
    
    // Initial Load
    loadAllLists();

    // Back button event listener
    backBtn.addEventListener('click', renderMainView);

    // Add task/list event listener
    addTaskBtn.addEventListener('click', () => {
        const newValue = newTaskInput.value.trim();

        if (newValue === '') {
            alert('Please enter a task or list name!');
            return;
        }

        if (currentView === 'main') {
            // --- ADD NEW LIST (CARD) ---
            const listId = Date.now().toString();
            const color = taskColors[colorIndex];
            colorIndex = (colorIndex + 1) % taskColors.length;

            allLists[listId] = {
                title: newValue,
                color: color,
                items: []
            };
            
            renderMainView(); // Re-render all lists
            saveAllLists();

        } else {
            // --- ADD NEW SUB-TASK (ITEM) ---
            const listId = currentView;
            
            // Add item to data structure
            allLists[listId].items.push({
                text: newValue,
                completed: false
            });

            // Re-render list view to display new item (and update indices)
            renderListView(listId);
            calculateListProgress(listId);
            saveAllLists(); 
        }

        newTaskInput.value = ''; // Clear input
    });
    
    // --- Popover and User Management ---
    saveBtn.addEventListener('click', () => {
        const enteredName = nameInput.value.trim();
        if (enteredName) {
            localStorage.setItem('username', enteredName);
            // Uses saved user name, e.g., "Abel"
            hey.textContent = `hey, ${enteredName}`; 
            namePopover.style.display = 'none';
        }
    });

    usericon.addEventListener('click', (event) => {
        namePopover.style.display = namePopover.style.display === 'flex' ? 'none' : 'flex';
        event.stopPropagation();
    });

    document.addEventListener('click', (event) => {
        if (!namePopover.contains(event.target) && event.target !== usericon) {
            namePopover.style.display = 'none';
        }
    });

    // --- Search functionality ---
    serc.addEventListener('input', () => {
        const searchTerm = serc.value.toLowerCase();
        
        // Only search in the current view (main list view or sub-task view)
        if (currentView === 'main') {
             main.querySelectorAll('.new-task').forEach(listDiv => {
                 const listTitle = listDiv.querySelector('.task-text').textContent.toLowerCase();
                 // Use 'flex' for visibility in the main view
                 listDiv.style.display = listTitle.includes(searchTerm) ? 'flex' : 'none'; 
             });
        } else {
             main.querySelectorAll('.task-item').forEach(itemDiv => {
                 const itemText = itemDiv.querySelector('span').textContent.toLowerCase();
                 // Use 'flex' for visibility in the list item view
                 itemDiv.style.display = itemText.includes(searchTerm) ? 'flex' : 'none';
             });
        }
    });
});