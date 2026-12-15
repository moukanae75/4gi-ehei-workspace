package ma.ehei;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;


public class ToDoListTest {
    private ToDoList todoListe;
    @BeforeEach
    void setUp() {
        todoListe = new ToDoList();
    }
    @Test
    void testAddTaskAndIds(){
        todoListe.addTask("Tache 1");
        todoListe.addTask("Tache 2");

        assertEquals(2,todoListe.getTasks().size());
        assertEquals(1,todoListe.getTasks().get(0).getId());
        assertEquals(2,todoListe.getTasks().get(1).getId());
    }
    @Test
    void testGetTasks() {
        todoListe.addTask("Apprendre Git");

        assertEquals("Apprendre Git",todoListe.getTasks().get(0).getMessage());
    }
    @Test
    void testUpdateTask() {
        todoListe.addTask("First message");
        todoListe.addTask("secande message");
        todoListe.updateTask(1, "Nouveau message");

        assertEquals("Nouveau message",todoListe.getTasks().get(0).getMessage());
    }
    @Test
    void testRemoveTask() {
        todoListe.addTask("First message");
        todoListe.addTask("secande message");

        todoListe.removeTask(1);

        assertEquals(1,todoListe.getTasks().size());
        assertEquals(2,todoListe.getTasks().get(0).getId());
    }
}