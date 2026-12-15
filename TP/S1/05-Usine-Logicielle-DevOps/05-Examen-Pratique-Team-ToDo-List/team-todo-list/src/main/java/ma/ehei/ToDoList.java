package ma.ehei;

import java.util.*;

import ma.ehei.Task;



public class ToDoList {

    private List<Task> tasks = new ArrayList<>();
    private int nextId = 1;

    public void addTask(String task) {
        tasks.add(new Task(nextId++,task));
    }

    public List<Task> getTasks() {
        return tasks;
    }

    public void updateTask(int id, String newTask) {
        for (Task t : tasks) {
            if (t.getId() == id) {
                t.setMessage(newTask);
                break;
            }
        }

    }

    public void removeTask(int id) {
        tasks.removeIf(t -> t.getId() == id);
    }
}