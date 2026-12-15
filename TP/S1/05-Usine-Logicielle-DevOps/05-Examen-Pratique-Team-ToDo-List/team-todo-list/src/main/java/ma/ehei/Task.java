package ma.ehei;

public class Task {
    private int id;
    private String message;

    public Task(int id, String message) {
        this.id = id;
        this.message = message;
    }

    public Task(){};

    public String getMessage() {
        return message;
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}